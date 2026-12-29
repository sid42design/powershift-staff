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

const STATUS_DOT: Record<AttendanceStatus, string> = {
  Present: 'var(--ps-green)',
  'Half Day': 'var(--ps-amber)',
  Late: 'var(--ps-amber)',
  Absent: 'var(--ps-red)',
  'On Leave': 'var(--ps-blue)',
  Holiday: 'var(--ps-accent)',
};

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

  const calendarDays = useMemo(() => {
    const [y, m] = monthFilter.split('-').map(Number);
    if (!y || !m) return { leadingEmpty: 0, days: [] as string[] };
    const firstDow = new Date(y, m - 1, 1).getDay();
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
        'Clock In',
        'Clock Out',
        'Duration',
        'Status',
        'Adjusted by Admin',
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isAdmin ? 'Attendance' : 'My attendance'}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Inspect daily clock-ins, adjust entries, and export monthly CSV logs'
              : 'Review your daily shift logs, monthly calendar, and CSV export'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {currentUser && !myTodayRecord?.checkIn && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => clockIn(currentUser.id)}
            >
              <LogIn size={14} strokeWidth={1.6} />
              Clock in
            </button>
          )}
          {currentUser && myTodayRecord?.checkIn && !myTodayRecord?.checkOut && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => clockOut(currentUser.id)}
            >
              <LogOutIcon size={14} strokeWidth={1.6} />
              Clock out
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
            <Download size={14} strokeWidth={1.6} />
            Export CSV
          </button>
          {isAdmin && (
            <>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkOpen(true)}
              >
                <Users size={14} strokeWidth={1.6} />
                Mark date
              </button>
              <button className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={14} strokeWidth={1.6} />
                Add entry
              </button>
            </>
          )}
        </div>
      </div>

      {/* Inline Status Tallies (No separate container cards) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px 24px',
          paddingBottom: 18,
          borderBottom: '1px solid var(--ps-hairline)',
        }}
      >
        {ALL_STATUSES.map((st) => (
          <div
            key={st}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: STATUS_DOT[st],
              }}
            />
            <span style={{ color: 'var(--ps-text-muted)' }}>{st}</span>
            <span className="font-accent tabular-nums" style={{ fontWeight: 600, color: '#ffffff' }}>
              {summary[st]}
            </span>
          </div>
        ))}
      </div>

      {/* Unboxed Filter Row */}
      <div className="filter-row">
        <div style={{ minWidth: 155 }}>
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
            aria-label="Filter by employee"
          >
            <option value="ALL">All team members</option>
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
          aria-label="Filter by status"
        >
          <option value="ALL">All statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: 260 }}>
          <Search
            size={15}
            strokeWidth={1.6}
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
            placeholder="Search by name or note"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        <div className="tab-strip" style={{ marginLeft: 'auto' }}>
          <button
            className={`tab-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <List size={14} strokeWidth={1.6} />
            Log
          </button>
          <button
            className={`tab-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            onClick={() => setViewMode('calendar')}
          >
            <Calendar size={14} strokeWidth={1.6} />
            Calendar
          </button>
        </div>
      </div>

      {/* Table or Calendar View */}
      {viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Date</th>
                {isAdmin && <th>Employee</th>}
                <th>Clock in</th>
                <th>Clock out</th>
                <th>Duration</th>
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
                    No attendance entries match these filters for {formatMonthLabel(monthFilter)}
                  </td>
                </tr>
              ) : (
                visibleRecords.map((rec) => {
                  const emp = staffMap.get(rec.staffId);
                  return (
                    <tr key={rec.id}>
                      <td className="tabular-nums" style={{ fontWeight: 500, color: '#fff' }}>
                        {formatDate(rec.date)}
                      </td>
                      {isAdmin && (
                        <td>
                          <div style={{ fontWeight: 600, color: '#fff' }}>
                            {emp?.name ?? rec.staffId}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                            {rec.staffId} · {emp?.department}
                          </div>
                        </td>
                      )}
                      <td className="tabular-nums">{formatTime12(rec.checkIn)}</td>
                      <td className="tabular-nums">{formatTime12(rec.checkOut)}</td>
                      <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)' }}>
                        {calcDurationHours(rec.checkIn, rec.checkOut)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <StatusBadge status={rec.status} />
                          {rec.overriddenByAdmin && (
                            <span
                              title="Adjusted by Admin"
                              style={{
                                fontSize: 11.5,
                                color: 'var(--ps-text-muted)',
                              }}
                            >
                              Adjusted
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                        {rec.notes || '—'}
                      </td>
                      {isAdmin && (
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              className="btn-icon"
                              onClick={() => openEditModal(rec)}
                              title="Edit entry"
                              aria-label="Edit entry"
                            >
                              <Edit2 size={14} strokeWidth={1.6} />
                            </button>
                            <button
                              className="btn-icon danger"
                              onClick={() => setDeleteTarget(rec)}
                              title="Delete entry"
                              aria-label="Delete entry"
                            >
                              <Trash2 size={14} strokeWidth={1.6} />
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
      ) : (
        <div>
          <div
            style={{
              paddingBottom: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <strong style={{ color: '#fff', fontWeight: 600 }}>
                {formatMonthLabel(monthFilter)}
              </strong>
              <span style={{ color: 'var(--ps-text-muted)', marginLeft: 10, fontSize: 13 }}>
                {staffMap.get(calendarTargetStaffId)?.name ?? 'Employee'}
              </span>
            </div>
            {isAdmin && employeeFilter === 'ALL' && (
              <span style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                Select a team member above to view their individual calendar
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
                        fontWeight: 600,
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
                      <span style={{ fontSize: 10.5, color: 'var(--ps-text-dim)' }}>
                        Off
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
                            style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}
                          >
                            {rec.checkIn}
                            {rec.checkOut ? `–${rec.checkOut}` : ''}
                          </span>
                        )}
                      </>
                    ) : hol ? (
                      <>
                        <StatusBadge status="Holiday" />
                        <span style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>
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
                {editingRec ? 'Edit attendance entry' : 'Add attendance entry'}
              </h3>
              <button className="btn-icon" onClick={() => setEditOpen(false)} aria-label="Close">
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>
            <form onSubmit={handleSaveRecord}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Staff member</label>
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
                      <label className="field-label">Clock in</label>
                      <input
                        className="input"
                        type="time"
                        value={formIn}
                        onChange={(e) => setFormIn(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Clock out</label>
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
                  <label className="field-label">Adjustment note</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Reason for manual adjustment"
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
                  Save entry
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
              <h3 className="modal-title">Mark attendance for date</h3>
              <button className="btn-icon" onClick={() => setBulkOpen(false)} aria-label="Close">
                <X size={16} strokeWidth={1.6} />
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
                  <label className="field-label">Status for all active staff</label>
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
                  <label className="field-label">Note (optional)</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Team offsite or schedule update"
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
                  Apply to active staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete attendance entry?"
        description={`Remove the attendance log for ${
          deleteTarget ? staffMap.get(deleteTarget.staffId)?.name ?? deleteTarget.staffId : ''
        } on ${deleteTarget ? formatDate(deleteTarget.date) : ''}.`}
        confirmLabel="Delete entry"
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
