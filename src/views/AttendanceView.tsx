import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  Edit2,
  List,
  LogIn,
  LogOut as LogOutIcon,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { AttendanceRecord, AttendanceStatus } from '../types';
import {
  calcDurationHours,
  exportToCSV,
  formatDate,
  formatMonthLabel,
  formatTime12,
  getTodayISO,
} from '../utils/format';

const ALL_STATUSES: AttendanceStatus[] = [
  'Present',
  'Half Day',
  'Late',
  'Absent',
  'On Leave',
  'Holiday',
];

export const AttendanceView: React.FC = () => {
  const {
    currentUser,
    staff,
    attendance,
    holidays,
    clockIn,
    clockOut,
    upsertAttendance,
    bulkMarkAttendance,
    deleteAttendance,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';
  const todayISO = getTodayISO();

  const [monthFilter, setMonthFilter] = useState(todayISO.slice(0, 7));
  const [employeeFilter, setEmployeeFilter] = useState<string>(
    isAdmin ? 'ALL' : currentUser?.id ?? 'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');

  // Edit / Add Attendance Modal (Admin)
  const [editOpen, setEditOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<AttendanceRecord | null>(null);
  const [formStaffId, setFormStaffId] = useState(staff[0]?.id ?? '');
  const [formDate, setFormDate] = useState(todayISO);
  const [formStatus, setFormStatus] = useState<AttendanceStatus>('Present');
  const [formIn, setFormIn] = useState('09:30');
  const [formOut, setFormOut] = useState('18:30');
  const [formNotes, setFormNotes] = useState('');

  // Bulk Mark Modal (Admin)
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkDate, setBulkDate] = useState(todayISO);
  const [bulkStatus, setBulkStatus] = useState<AttendanceStatus>('Present');
  const [bulkNotes, setBulkNotes] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);
  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h])),
    [holidays]
  );

  const visibleRecords = useMemo(() => {
    const scopedStaffId = isAdmin ? employeeFilter : currentUser?.id ?? '';
    return attendance
      .filter((a) => {
        if (monthFilter && !a.date.startsWith(monthFilter)) return false;
        if (scopedStaffId !== 'ALL' && a.staffId !== scopedStaffId) return false;
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        if (search.trim()) {
          const emp = staffMap.get(a.staffId);
          const hay = `${emp?.name ?? ''} ${emp?.id ?? ''} ${a.notes ?? ''} ${a.date}`.toLowerCase();
          if (!hay.includes(search.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) =>
        b.date !== a.date
          ? b.date.localeCompare(a.date)
          : a.staffId.localeCompare(b.staffId)
      );
  }, [
    attendance,
    monthFilter,
    employeeFilter,
    statusFilter,
    search,
    isAdmin,
    currentUser,
    staffMap,
  ]);

  const summary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      Present: 0,
      'Half Day': 0,
      Late: 0,
      Absent: 0,
      'On Leave': 0,
      Holiday: 0,
    };
    for (const r of visibleRecords) counts[r.status]++;
    return counts;
  }, [visibleRecords]);

  // Calendar grid generation for monthFilter
  const calendarDays = useMemo(() => {
    const [y, m] = monthFilter.split('-').map(Number);
    if (!y || !m) return { leadingEmpty: 0, days: [] as string[] };
    const firstDow = new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat
    const totalDays = new Date(y, m, 0).getDate();
    const days: string[] = [];
    for (let d = 1; d <= totalDays; d++) {
      days.push(
        `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return { leadingEmpty: firstDow, days };
  }, [monthFilter]);

  const calendarTargetStaffId =
    isAdmin && employeeFilter !== 'ALL'
      ? employeeFilter
      : isAdmin
      ? staff[0]?.id ?? ''
      : currentUser?.id ?? '';

  const myTodayRecord = currentUser
    ? attendance.find((a) => a.staffId === currentUser.id && a.date === todayISO)
    : undefined;

  const openAddModal = () => {
    setEditingRec(null);
    setFormStaffId(
      isAdmin && employeeFilter !== 'ALL' ? employeeFilter : staff[0]?.id ?? ''
    );
    setFormDate(todayISO);
    setFormStatus('Present');
    setFormIn('09:30');
    setFormOut('18:30');
    setFormNotes('');
    setEditOpen(true);
  };

  const openEditModal = (rec: AttendanceRecord) => {
    setEditingRec(rec);
    setFormStaffId(rec.staffId);
    setFormDate(rec.date);
    setFormStatus(rec.status);
    setFormIn(rec.checkIn ?? '');
    setFormOut(rec.checkOut ?? '');
    setFormNotes(rec.notes ?? '');
    setEditOpen(true);
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const needsTimes =
      formStatus === 'Present' || formStatus === 'Late' || formStatus === 'Half Day';
    upsertAttendance({
      id: editingRec?.id,
      staffId: formStaffId,
      date: formDate,
      status: formStatus,
      checkIn: needsTimes && formIn ? formIn : undefined,
      checkOut: needsTimes && formOut ? formOut : undefined,
      notes: formNotes.trim() || undefined,
    });
    setEditOpen(false);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeIds = staff.filter((s) => s.status === 'Active').map((s) => s.id);
    bulkMarkAttendance(bulkDate, activeIds, bulkStatus, bulkNotes.trim() || undefined);
    setBulkOpen(false);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `Powershift_Attendance_${monthFilter}.csv`,
      [
        'Date',
        'Employee ID',
        'Employee Name',
        'Department',
        'Check In',
        'Check Out',
        'Duration',
        'Status',
        'Admin Override',
        'Notes',
      ],
      visibleRecords.map((r) => {
        const emp = staffMap.get(r.staffId);
        return [
          r.date,
          r.staffId,
          emp?.name ?? r.staffId,
          emp?.department ?? '',
          r.checkIn ?? '',
          r.checkOut ?? '',
          calcDurationHours(r.checkIn, r.checkOut),
          r.status,
          r.overriddenByAdmin ? 'Yes' : 'No',
          r.notes ?? '',
        ];
      })
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">
            {isAdmin ? 'Attendance Management' : 'My Attendance'}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Review daily logs, override records, mark team attendance, and export monthly CSV reports.'
              : 'Track your daily check-in/out logs, monthly calendar, and export personal attendance CSV.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {currentUser && !myTodayRecord?.checkIn && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => clockIn(currentUser.id)}
            >
              <LogIn size={14} />
              Clock In Today
            </button>
          )}
          {currentUser && myTodayRecord?.checkIn && !myTodayRecord?.checkOut && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => clockOut(currentUser.id)}
            >
              <LogOutIcon size={14} />
              Clock Out Today
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
            <Download size={14} />
            Export CSV
          </button>
          {isAdmin && (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setBulkOpen(true)}
              >
                <Users size={14} />
                Bulk Mark Date
              </button>
              <button className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={14} />
                Add / Override
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {ALL_STATUSES.map((st) => (
          <div
            key={st}
            className="panel"
            style={{
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <StatusBadge status={st} />
            <span className="font-accent tabular-nums" style={{ fontWeight: 700, color: '#fff' }}>
              {summary[st]}
            </span>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="field-group" style={{ minWidth: 155 }}>
          <input
            className="input"
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
          />
        </div>

        {isAdmin && (
          <select
            className="select"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            style={{ width: 'auto', minWidth: 190 }}
          >
            <option value="ALL">All Team Members</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        )}

        <select
          className="select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)}
          style={{ width: 'auto', minWidth: 150 }}
        >
          <option value="ALL">All Statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: 260 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ps-text-dim)',
            }}
          />
          <input
            className="input"
            placeholder="Search notes or staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        <div
          style={{
            marginLeft: 'auto',
            display: 'inline-flex',
            backgroundColor: '#0e0e0e',
            border: '1px solid var(--ps-border)',
            borderRadius: 8,
            padding: 3,
            gap: 3,
          }}
        >
          <button
            className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : ''}`}
            style={
              viewMode !== 'table'
                ? { background: 'transparent', color: 'var(--ps-text-muted)' }
                : undefined
            }
            onClick={() => setViewMode('table')}
          >
            <List size={14} />
            Log
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : ''}`}
            style={
              viewMode !== 'calendar'
                ? { background: 'transparent', color: 'var(--ps-text-muted)' }
                : undefined
            }
            onClick={() => setViewMode('calendar')}
          >
            <Calendar size={14} />
            Calendar
          </button>
        </div>
      </div>

      {/* Table or Calendar View */}
      {viewMode === 'table' ? (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Date</th>
                  {isAdmin && <th>Employee</th>}
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Hours</th>
                  <th>Status</th>
                  <th>Notes</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 8 : 6}
                      style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                    >
                      No attendance entries found for {formatMonthLabel(monthFilter)}.
                    </td>
                  </tr>
                ) : (
                  visibleRecords.map((rec) => {
                    const emp = staffMap.get(rec.staffId);
                    return (
                      <tr key={rec.id}>
                        <td className="tabular-nums" style={{ fontWeight: 600, color: '#fff' }}>
                          {formatDate(rec.date)}
                        </td>
                        {isAdmin && (
                          <td>
                            <div style={{ fontWeight: 700, color: '#fff' }}>
                              {emp?.name ?? rec.staffId}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>
                              {rec.staffId} • {emp?.department}
                            </div>
                          </td>
                        )}
                        <td className="tabular-nums">{formatTime12(rec.checkIn)}</td>
                        <td className="tabular-nums">{formatTime12(rec.checkOut)}</td>
                        <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)' }}>
                          {calcDurationHours(rec.checkIn, rec.checkOut)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <StatusBadge status={rec.status} />
                            {rec.overriddenByAdmin && (
                              <span
                                title="Edited by Admin"
                                style={{
                                  fontSize: 10.5,
                                  color: 'var(--ps-accent)',
                                  fontWeight: 700,
                                }}
                              >
                                EDITED
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                          {rec.notes || '—'}
                        </td>
                        {isAdmin && (
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                className="btn-icon"
                                onClick={() => openEditModal(rec)}
                                title="Edit / Override"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                className="btn-icon danger"
                                onClick={() => setDeleteTarget(rec)}
                                title="Delete record"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--ps-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <strong style={{ color: '#fff' }}>
                {formatMonthLabel(monthFilter)} Calendar
              </strong>
              <span style={{ color: 'var(--ps-text-muted)', marginLeft: 10, fontSize: 12.5 }}>
                Showing: {staffMap.get(calendarTargetStaffId)?.name ?? 'Employee'}
              </span>
            </div>
            {isAdmin && employeeFilter === 'ALL' && (
              <span style={{ fontSize: 12, color: 'var(--ps-accent)' }}>
                Tip: Select a specific employee in the filter above to inspect their calendar.
              </span>
            )}
          </div>
          <div className="calendar-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="calendar-head">
                {d}
              </div>
            ))}
            {Array.from({ length: calendarDays.leadingEmpty }).map((_, idx) => (
              <div key={`e-${idx}`} className="calendar-cell empty" />
            ))}
            {calendarDays.days.map((dateStr) => {
              const dow = new Date(`${dateStr}T00:00:00`).getDay();
              const isWeekend = dow === 0 || dow === 6;
              const rec = attendance.find(
                (a) => a.staffId === calendarTargetStaffId && a.date === dateStr
              );
              const hol = holidayMap.get(dateStr);
              const dayNum = Number(dateStr.slice(-2));
              return (
                <div
                  key={dateStr}
                  className={`calendar-cell ${isWeekend ? 'weekend' : ''} ${
                    dateStr === todayISO ? 'today' : ''
                  }`}
                  onClick={() => {
                    if (!isAdmin) return;
                    if (rec) openEditModal(rec);
                    else {
                      setEditingRec(null);
                      setFormStaffId(calendarTargetStaffId);
                      setFormDate(dateStr);
                      setFormStatus(hol ? 'Holiday' : 'Present');
                      setFormIn('09:30');
                      setFormOut('18:30');
                      setFormNotes(hol?.name ?? '');
                      setEditOpen(true);
                    }
                  }}
                  style={{ cursor: isAdmin ? 'pointer' : 'default' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      className="font-accent tabular-nums"
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color:
                          dateStr === todayISO
                            ? 'var(--ps-accent)'
                            : isWeekend
                            ? 'var(--ps-text-dim)'
                            : '#fff',
                      }}
                    >
                      {dayNum}
                    </span>
                    {isWeekend && !rec && (
                      <span style={{ fontSize: 10, color: 'var(--ps-text-dim)' }}>
                        WEEKEND
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {rec ? (
                      <>
                        <StatusBadge status={rec.status} />
                        {rec.checkIn && (
                          <span
                            className="tabular-nums"
                            style={{ fontSize: 10.5, color: 'var(--ps-text-muted)' }}
                          >
                            {rec.checkIn}
                            {rec.checkOut ? `–${rec.checkOut}` : ''}
                          </span>
                        )}
                      </>
                    ) : hol ? (
                      <>
                        <StatusBadge status="Holiday" />
                        <span style={{ fontSize: 10.5, color: 'var(--ps-text-muted)' }}>
                          {hol.name}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Admin Add/Edit Attendance Modal */}
      {editOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRec ? 'Override Attendance Record' : 'Add Attendance Record'}
              </h3>
              <button className="btn-icon" onClick={() => setEditOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveRecord}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Staff Member</label>
                    <select
                      className="select"
                      value={formStaffId}
                      onChange={(e) => setFormStaffId(e.target.value)}
                      disabled={Boolean(editingRec)}
                    >
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.id})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Date</label>
                    <input
                      className="input"
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">Status</label>
                  <select
                    className="select"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as AttendanceStatus)}
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {(formStatus === 'Present' ||
                  formStatus === 'Late' ||
                  formStatus === 'Half Day') && (
                  <div className="grid-2">
                    <div className="field-group">
                      <label className="field-label">Check In</label>
                      <input
                        className="input"
                        type="time"
                        value={formIn}
                        onChange={(e) => setFormIn(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Check Out</label>
                      <input
                        className="input"
                        type="time"
                        value={formOut}
                        onChange={(e) => setFormOut(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Override Reason / Notes</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Manual shift adjustment approved by Admin"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Bulk Mark Modal */}
      {bulkOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Mark Active Team Attendance</h3>
              <button className="btn-icon" onClick={() => setBulkOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="field-group">
                  <label className="field-label">Date</label>
                  <input
                    className="input"
                    type="date"
                    value={bulkDate}
                    onChange={(e) => setBulkDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Status for All Active Staff</label>
                  <select
                    className="select"
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value as AttendanceStatus)}
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Notes (optional)</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Studio offsite day"
                    value={bulkNotes}
                    onChange={(e) => setBulkNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setBulkOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Apply to Active Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Attendance Record?"
        description={`Delete attendance log for ${
          deleteTarget ? staffMap.get(deleteTarget.staffId)?.name ?? deleteTarget.staffId : ''
        } on ${deleteTarget ? formatDate(deleteTarget.date) : ''}?`}
        confirmLabel="Delete Record"
        danger={true}
        onConfirm={() => {
          if (deleteTarget) deleteAttendance(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
