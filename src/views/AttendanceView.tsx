import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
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
import type { NavContext } from '../App';
import { AttendanceEditRequestModal } from '../components/AttendanceEditRequestModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type {
  AttendanceCorrectionRequest,
  AttendanceRecord,
  AttendanceStatus,
  CorrectionStatus,
  PunchSession,
} from '../types';
import {
  calcRecordDuration,
  calcRecordWorkedMinutes,
  exportToCSV,
  formatDate,
  formatMinutesDuration,
  formatMonthLabel,
  formatSessionsSummary,
  getRecordSessions,
  getTodayISO,
  isRecordActive,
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
  Holiday: 'var(--ps-text-strong)',
};

const SHORT_STATUS: Record<AttendanceStatus, string> = {
  Present: 'P',
  'Half Day': 'HD',
  Late: 'L',
  Absent: 'A',
  'On Leave': 'LV',
  Holiday: 'H',
};

interface AttendanceViewProps {
  navContext?: NavContext | null;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ navContext }) => {
  const {
    currentUser,
    isAdminView,
    staff,
    attendance,
    attendanceCorrections,
    holidays,
    clockIn,
    clockOut,
    upsertAttendance,
    bulkMarkAttendance,
    deleteAttendance,
    cancelAttendanceCorrection,
    reviewAttendanceCorrection,
  } = useApp();

  const isAdmin = isAdminView;
  const todayISO = getTodayISO();

  const [monthFilter, setMonthFilter] = useState(todayISO.slice(0, 7));
  const [employeeFilter, setEmployeeFilter] = useState<string>(
    isAdmin ? navContext?.attendanceEmployeeId ?? 'ALL' : currentUser?.id ?? 'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [reqStatusFilter, setReqStatusFilter] = useState<'ALL' | CorrectionStatus>('ALL');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'calendar' | 'requests'>(
    navContext?.attendanceTab ?? 'table'
  );

  // Employee Request Login/Logout Edit Modal
  const [requestModalTarget, setRequestModalTarget] = useState<{
    record?: AttendanceRecord | null;
    date?: string;
  } | null>(null);

  // Edit / Add Attendance Modal (Admin, 24hr time inputs)
  const [editOpen, setEditOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<AttendanceRecord | null>(null);
  const [formStaffId, setFormStaffId] = useState(staff[0]?.id ?? '');
  const [formDate, setFormDate] = useState(todayISO);
  const [formStatus, setFormStatus] = useState<AttendanceStatus>('Present');
  const [formSessions, setFormSessions] = useState<PunchSession[]>([
    { checkIn: '09:30', checkOut: '18:30' },
  ]);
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

  const scopedCorrections = useMemo(() => {
    const scopedStaffId = isAdmin ? employeeFilter : currentUser?.id ?? '';
    return attendanceCorrections
      .filter((c) => {
        if (!isAdmin && c.staffId !== currentUser?.id) return false;
        if (isAdmin && scopedStaffId !== 'ALL' && c.staffId !== scopedStaffId) return false;
        if (reqStatusFilter !== 'ALL' && c.status !== reqStatusFilter) return false;
        if (search.trim()) {
          const emp = staffMap.get(c.staffId);
          const hay = `${emp?.name ?? ''} ${emp?.id ?? ''} ${c.reason} ${c.date} ${c.id}`.toLowerCase();
          if (!hay.includes(search.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) =>
        b.appliedAt !== a.appliedAt
          ? b.appliedAt.localeCompare(a.appliedAt)
          : b.date.localeCompare(a.date)
      );
  }, [
    attendanceCorrections,
    isAdmin,
    employeeFilter,
    currentUser,
    reqStatusFilter,
    search,
    staffMap,
  ]);

  const pendingCorrectionsCount = useMemo(() => {
    return attendanceCorrections.filter(
      (c) => c.status === 'Pending' && (isAdmin || c.staffId === currentUser?.id)
    ).length;
  }, [attendanceCorrections, isAdmin, currentUser]);

  const pendingByStaffDate = useMemo(() => {
    const map = new Map<string, AttendanceCorrectionRequest>();
    for (const c of attendanceCorrections) {
      if (c.status === 'Pending') {
        map.set(`${c.staffId}::${c.date}`, c);
      }
    }
    return map;
  }, [attendanceCorrections]);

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
  const myActiveNow = isRecordActive(myTodayRecord);

  const openAddModal = () => {
    setEditingRec(null);
    setFormStaffId(
      isAdmin && employeeFilter !== 'ALL' ? employeeFilter : staff[0]?.id ?? ''
    );
    setFormDate(todayISO);
    setFormStatus('Present');
    setFormSessions([{ checkIn: '09:30', checkOut: '18:30' }]);
    setFormNotes('');
    setEditOpen(true);
  };

  const openEditModal = (rec: AttendanceRecord) => {
    const sess = getRecordSessions(rec);
    setEditingRec(rec);
    setFormStaffId(rec.staffId);
    setFormDate(rec.date);
    setFormStatus(rec.status);
    setFormSessions(
      sess.length > 0 ? sess : [{ checkIn: '09:30', checkOut: '18:30' }]
    );
    setFormNotes(rec.notes ?? '');
    setEditOpen(true);
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const needsTimes =
      formStatus === 'Present' || formStatus === 'Late' || formStatus === 'Half Day';
    const validSessions = needsTimes
      ? formSessions.filter((s) => Boolean(s.checkIn))
      : undefined;
    upsertAttendance({
      id: editingRec?.id,
      staffId: formStaffId,
      date: formDate,
      status: formStatus,
      checkIn: validSessions?.[0]?.checkIn,
      checkOut:
        validSessions && validSessions.length > 0
          ? validSessions[validSessions.length - 1].checkOut
          : undefined,
      sessions: validSessions,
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
        'Hours Worked',
        'Status',
        'Adjusted',
        'Notes',
      ],
      visibleRecords.map((r) => {
        const emp = staffMap.get(r.staffId);
        return [
          formatDate(r.date),
          r.staffId,
          emp?.name ?? r.staffId,
          emp?.department ?? '',
          calcRecordDuration(r),
          r.status,
          r.overriddenByAdmin ? 'Yes' : 'No',
          r.notes ?? '',
        ];
      })
    );
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isAdmin ? 'Attendance' : 'My attendance'}</h1>
          <p className="page-subtitle">Daily hours worked and monthly logs</p>
        </div>

        <div className="page-actions">
          {currentUser &&
            (myActiveNow ? (
              <button
                className={`btn ${isAdmin ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                onClick={() => clockOut(currentUser.id)}
              >
                <LogOutIcon size={14} strokeWidth={1.5} />
                Clock out
              </button>
            ) : (
              <button
                className={`btn ${isAdmin ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                onClick={() => clockIn(currentUser.id)}
              >
                <LogIn size={14} strokeWidth={1.5} />
                {myTodayRecord ? 'Clock in again' : 'Clock in'}
              </button>
            ))}
          {!isAdmin && currentUser && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setRequestModalTarget({
                  record: myTodayRecord ?? null,
                  date: todayISO,
                })
              }
            >
              <Clock size={14} strokeWidth={1.5} />
              Request time edit
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
            <Download size={14} strokeWidth={1.5} />
            Export CSV
          </button>
          {isAdmin && (
            <>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkOpen(true)}
              >
                <Users size={14} strokeWidth={1.5} />
                Mark date
              </button>
              <button className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={14} strokeWidth={1.5} />
                Add entry
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Band */}
      {viewMode !== 'requests' && (
        <section className="section-band" aria-label="Attendance status summary" style={{ paddingTop: 16, paddingBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px 24px',
            }}
          >
            {ALL_STATUSES.map((st) => {
              const isSelected = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  className={`status-filter-pill ${isSelected ? 'active' : ''}`}
                  onClick={() => setStatusFilter((prev) => (prev === st ? 'ALL' : st))}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      backgroundColor: STATUS_DOT[st],
                    }}
                  />
                  <span style={{ color: isSelected ? '#ffffff' : 'var(--ps-text-muted)' }}>
                    {st}
                  </span>
                  <span
                    className="font-accent tabular-nums"
                    style={{ fontWeight: 500, color: '#ffffff' }}
                  >
                    {summary[st]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Row */}
      <div className="filter-row">
        <div className="filter-control">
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
            className="select filter-control"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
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

        {viewMode === 'requests' ? (
          <select
            className="select filter-control"
            value={reqStatusFilter}
            onChange={(e) => setReqStatusFilter(e.target.value as 'ALL' | CorrectionStatus)}
            aria-label="Filter time-edit requests by status"
          >
            <option value="ALL">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        ) : (
          <select
            className="select filter-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)}
            aria-label="Filter by status"
          >
            <option value="ALL">All statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}

        <div className="filter-search">
          <Search
            size={16}
            strokeWidth={1.5}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ps-text-dim)',
            }}
          />
          <input
            className="input"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>

        <div className="tab-strip filter-tabs">
          <button
            className={`tab-btn ${viewMode === 'table' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setViewMode('table')}
          >
            <List size={14} strokeWidth={1.5} />
            Log
          </button>
          <button
            className={`tab-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setViewMode('calendar')}
          >
            <Calendar size={14} strokeWidth={1.5} />
            Calendar
          </button>
          <button
            className={`tab-btn ${viewMode === 'requests' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setViewMode('requests')}
          >
            <Clock size={14} strokeWidth={1.5} />
            Requests
            {pendingCorrectionsCount > 0 && (
              <span
                className="tabular-nums"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 18,
                  height: 18,
                  padding: '0 5px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: 'var(--ps-accent)',
                  color: '#000',
                }}
              >
                {pendingCorrectionsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Table / Mobile Cards or Calendar */}
      {viewMode === 'table' ? (
        <>
          <div className="table-wrap desktop-table-only">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Date</th>
                  {isAdmin && <th>Employee</th>}
                  <th>Hours worked</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 6 : 5}
                      style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                    >
                      No matching attendance logs
                    </td>
                  </tr>
                ) : (
                  visibleRecords.map((rec) => {
                    const emp = staffMap.get(rec.staffId);
                    const hasPendingEdit = pendingByStaffDate.has(`${rec.staffId}::${rec.date}`);
                    return (
                      <tr key={rec.id}>
                        <td className="tabular-nums" style={{ fontWeight: 500, color: '#fff', whiteSpace: 'nowrap' }}>
                          {formatDate(rec.date)}
                        </td>
                        {isAdmin && (
                          <td>
                            <div style={{ fontWeight: 500, color: '#fff' }}>
                              {emp?.name ?? rec.staffId}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                              {rec.staffId} · {emp?.department}
                            </div>
                          </td>
                        )}
                        <td className="tabular-nums" style={{ color: '#fff', whiteSpace: 'nowrap' }}>
                          {calcRecordDuration(rec)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <StatusBadge status={rec.status} />
                            {rec.overriddenByAdmin && (
                              <span
                                title="Adjusted by admin"
                                style={{ fontSize: 12, color: 'var(--ps-text-dim)' }}
                              >
                                Edited
                              </span>
                            )}
                            {hasPendingEdit && (
                              <span
                                title="Time-edit request pending admin review"
                                style={{ fontSize: 12, color: 'var(--ps-accent)' }}
                              >
                                Pending edit
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                          {rec.notes || '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {isAdmin ? (
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                className="btn-icon"
                                onClick={() => openEditModal(rec)}
                                title="Edit entry"
                                aria-label="Edit entry"
                              >
                                <Edit2 size={14} strokeWidth={1.5} />
                              </button>
                              <button
                                className="btn-icon danger"
                                onClick={() => setDeleteTarget(rec)}
                                title="Delete entry"
                                aria-label="Delete entry"
                              >
                                <Trash2 size={14} strokeWidth={1.5} />
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                setRequestModalTarget({
                                  record: rec,
                                  date: rec.date,
                                })
                              }
                              title="Request login/logout time edit"
                            >
                              <Edit2 size={13} strokeWidth={1.5} />
                              {hasPendingEdit ? 'Edit pending' : 'Edit time'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Attendance List */}
          <div className="mobile-row-list">
            {visibleRecords.length === 0 ? (
              <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--ps-text-muted)' }}>
                No matching attendance logs
              </div>
            ) : (
              visibleRecords.map((rec) => {
                const emp = staffMap.get(rec.staffId);
                const dur = calcRecordDuration(rec);
                const hasPendingEdit = pendingByStaffDate.has(`${rec.staffId}::${rec.date}`);
                return (
                  <div key={rec.id} className="mobile-row-item">
                    <div className="mobile-row-top">
                      <div>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {isAdmin ? emp?.name ?? rec.staffId : formatDate(rec.date)}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {isAdmin ? `${formatDate(rec.date)} · ${emp?.department ?? ''}` : emp?.department}
                        </div>
                      </div>
                      <StatusBadge status={rec.status} />
                    </div>

                    <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                      Hours worked: <span style={{ color: '#fff', fontWeight: 500 }}>{dur}</span>
                    </div>

                    {hasPendingEdit && (
                      <div style={{ fontSize: 12, color: 'var(--ps-accent)' }}>
                        Pending time edit
                      </div>
                    )}

                    {rec.notes && (
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {rec.notes}
                      </div>
                    )}

                    <div className="mobile-row-actions">
                      {isAdmin ? (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(rec)}
                          >
                            <Edit2 size={14} strokeWidth={1.5} />
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteTarget(rec)}
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                            Delete
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setRequestModalTarget({
                              record: rec,
                              date: rec.date,
                            })
                          }
                        >
                          <Edit2 size={14} strokeWidth={1.5} />
                          {hasPendingEdit ? 'Edit pending' : 'Edit time'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : viewMode === 'calendar' ? (
        <div>
          <div
            style={{
              paddingBottom: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <span style={{ color: '#fff', fontWeight: 500 }}>
                {formatMonthLabel(monthFilter)}
              </span>
              <span style={{ color: 'var(--ps-text-muted)', marginLeft: 12, fontSize: 13 }}>
                {staffMap.get(calendarTargetStaffId)?.name ?? 'Employee'}
              </span>
            </div>
            {isAdmin && employeeFilter === 'ALL' && (
              <span style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                Select a team member above
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 16px',
              paddingBottom: 12,
              fontSize: 12,
              color: 'var(--ps-text-muted)',
            }}
          >
            {ALL_STATUSES.map((st) => (
              <span key={st} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: STATUS_DOT[st],
                  }}
                />
                {SHORT_STATUS[st]}: {st}
              </span>
            ))}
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
              const activeStatus = rec?.status ?? (hol ? 'Holiday' : undefined);
              const canClickCell = isAdmin || dateStr <= todayISO;
              const hasPendingCellEdit = pendingByStaffDate.has(
                `${calendarTargetStaffId}::${dateStr}`
              );
              return (
                <div
                  key={dateStr}
                  className={`calendar-cell ${isWeekend ? 'weekend' : ''} ${
                    dateStr === todayISO ? 'today' : ''
                  }`}
                  onClick={() => {
                    if (isAdmin) {
                      if (rec) openEditModal(rec);
                      else {
                        setEditingRec(null);
                        setFormStaffId(calendarTargetStaffId);
                        setFormDate(dateStr);
                        setFormStatus(hol ? 'Holiday' : 'Present');
                        setFormSessions([{ checkIn: '09:30', checkOut: '18:30' }]);
                        setFormNotes(hol?.name ?? '');
                        setEditOpen(true);
                      }
                    } else if (dateStr <= todayISO) {
                      setRequestModalTarget({
                        record: rec ?? null,
                        date: dateStr,
                      });
                    }
                  }}
                  style={{ cursor: canClickCell ? 'pointer' : 'default' }}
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
                        fontWeight: 500,
                        color:
                          dateStr === todayISO
                            ? '#ffffff'
                            : isWeekend
                            ? 'var(--ps-text-dim)'
                            : '#fff',
                      }}
                    >
                      {dayNum}
                    </span>
                    {hasPendingCellEdit && (
                      <span
                        title="Time edit requested"
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          backgroundColor: 'var(--ps-accent)',
                        }}
                      />
                    )}
                  </div>
                  {activeStatus && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span className="cal-badge-full">
                        <StatusBadge status={activeStatus} />
                      </span>
                      <span
                        className="badge-cal cal-badge-short"
                        style={{
                          color: STATUS_DOT[activeStatus],
                        }}
                      >
                        {SHORT_STATUS[activeStatus]}
                      </span>
                      {rec && calcRecordDuration(rec) !== '—' && (
                        <span
                          className="tabular-nums cal-badge-full"
                          style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}
                        >
                          {calcRecordDuration(rec)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        (() => {
          const visibleCorrections = scopedCorrections.filter(
            (req) => reqStatusFilter === 'ALL' || req.status === reqStatusFilter
          );
          const reqBadgeColor = (status: CorrectionStatus) =>
            status === 'Approved'
              ? '#4ade80'
              : status === 'Rejected'
              ? '#f87171'
              : 'var(--ps-accent)';

          return (
            <>
              <div className="table-wrap desktop-table-only">
                <table className="ps-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      {isAdmin && <th>Employee</th>}
                      <th>Current (24h)</th>
                      <th>Requested (24h)</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCorrections.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isAdmin ? 7 : 6}
                          style={{
                            textAlign: 'center',
                            padding: 36,
                            color: 'var(--ps-text-muted)',
                          }}
                        >
                          No matching time-edit requests
                        </td>
                      </tr>
                    ) : (
                      visibleCorrections.map((req) => {
                        const emp = staffMap.get(req.staffId);
                        const origSessions = req.originalSessions ?? [];
                        const origSummary =
                          origSessions.length > 0
                            ? formatSessionsSummary({ sessions: origSessions })
                            : 'No entry';
                        const origMins = calcRecordWorkedMinutes({
                          sessions: origSessions,
                        });
                        const propSummary = formatSessionsSummary({
                          sessions: req.proposedSessions,
                        });
                        const propMins = calcRecordWorkedMinutes({
                          sessions: req.proposedSessions,
                        });
                        const canApprove = isAdmin && req.status === 'Pending';
                        const canWithdraw =
                          !isAdmin &&
                          req.status === 'Pending' &&
                          req.staffId === currentUser?.id;

                        return (
                          <tr key={req.id}>
                            <td
                              className="tabular-nums"
                              style={{ fontWeight: 500, color: '#fff', whiteSpace: 'nowrap' }}
                            >
                              {formatDate(req.date)}
                            </td>
                            {isAdmin && (
                              <td>
                                <div style={{ fontWeight: 500, color: '#fff' }}>
                                  {emp?.name ?? req.staffId}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                                  {req.staffId} · {emp?.department}
                                </div>
                              </td>
                            )}
                            <td className="tabular-nums">
                              <div style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                                {origSummary}
                              </div>
                              {origMins > 0 && (
                                <div style={{ fontSize: 11.5, color: 'var(--ps-text-dim)' }}>
                                  {formatMinutesDuration(origMins)}
                                </div>
                              )}
                            </td>
                            <td className="tabular-nums">
                              <div style={{ color: '#fff', fontWeight: 500, fontSize: 12.5 }}>
                                {propSummary}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                                {propMins > 0 ? formatMinutesDuration(propMins) : 'Open punch'}
                                {req.proposedStatus ? ` · ${req.proposedStatus}` : ''}
                              </div>
                            </td>
                            <td style={{ color: 'var(--ps-text-muted)', fontSize: 12.5, maxWidth: 260 }}>
                              <div>{req.reason}</div>
                              {req.adminNote && (
                                <div style={{ fontSize: 11.5, color: 'var(--ps-text-dim)', marginTop: 2 }}>
                                  Note: {req.adminNote}
                                </div>
                              )}
                            </td>
                            <td>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: 12.5,
                                  fontWeight: 500,
                                  color: reqBadgeColor(req.status),
                                }}
                              >
                                <span
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    backgroundColor: reqBadgeColor(req.status),
                                  }}
                                />
                                {req.status}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              {canApprove ? (
                                <div style={{ display: 'inline-flex', gap: 6 }}>
                                  <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => reviewAttendanceCorrection(req.id, 'Approved')}
                                    title="Approve and apply requested times"
                                  >
                                    <Check size={13} strokeWidth={1.75} />
                                    Approve
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => reviewAttendanceCorrection(req.id, 'Rejected')}
                                    title="Decline request"
                                  >
                                    <X size={13} strokeWidth={1.75} />
                                    Decline
                                  </button>
                                </div>
                              ) : canWithdraw ? (
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => cancelAttendanceCorrection(req.id)}
                                >
                                  Withdraw
                                </button>
                              ) : (
                                <span
                                  style={{ fontSize: 12, color: 'var(--ps-text-dim)' }}
                                >
                                  {req.reviewedBy
                                    ? staffMap.get(req.reviewedBy)?.name ?? req.reviewedBy
                                    : '—'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mobile-row-list">
                {visibleCorrections.length === 0 ? (
                  <div
                    style={{
                      padding: '28px 0',
                      textAlign: 'center',
                      color: 'var(--ps-text-muted)',
                    }}
                  >
                    No matching time-edit requests
                  </div>
                ) : (
                  visibleCorrections.map((req) => {
                    const emp = staffMap.get(req.staffId);
                    const origSessions = req.originalSessions ?? [];
                    const origSummary =
                      origSessions.length > 0
                        ? formatSessionsSummary({ sessions: origSessions })
                        : 'No entry';
                    const propSummary = formatSessionsSummary({
                      sessions: req.proposedSessions,
                    });
                    const propMins = calcRecordWorkedMinutes({
                      sessions: req.proposedSessions,
                    });
                    const canApprove = isAdmin && req.status === 'Pending';
                    const canWithdraw =
                      !isAdmin &&
                      req.status === 'Pending' &&
                      req.staffId === currentUser?.id;

                    return (
                      <div key={req.id} className="mobile-row-item">
                        <div className="mobile-row-top">
                          <div>
                            <div style={{ fontWeight: 500, color: '#fff' }}>
                              {isAdmin ? emp?.name ?? req.staffId : formatDate(req.date)}
                            </div>
                            <div
                              className="tabular-nums"
                              style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}
                            >
                              {isAdmin
                                ? `${formatDate(req.date)} · ${emp?.department ?? ''}`
                                : emp?.department}
                            </div>
                          </div>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: 12.5,
                              fontWeight: 500,
                              color: reqBadgeColor(req.status),
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                backgroundColor: reqBadgeColor(req.status),
                              }}
                            />
                            {req.status}
                          </span>
                        </div>

                        <div
                          className="tabular-nums"
                          style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}
                        >
                          Current: <span style={{ color: '#fff' }}>{origSummary}</span>
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}
                        >
                          Requested:{' '}
                          <span style={{ color: '#fff', fontWeight: 500 }}>
                            {propSummary}
                            {propMins > 0 ? ` (${formatMinutesDuration(propMins)})` : ''}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {req.reason}
                        </div>
                        {req.adminNote && (
                          <div style={{ fontSize: 11.5, color: 'var(--ps-text-dim)' }}>
                            Note: {req.adminNote}
                          </div>
                        )}

                        {(canApprove || canWithdraw) && (
                          <div className="mobile-row-actions">
                            {canApprove ? (
                              <>
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => reviewAttendanceCorrection(req.id, 'Approved')}
                                >
                                  <Check size={14} strokeWidth={1.75} />
                                  Approve
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => reviewAttendanceCorrection(req.id, 'Rejected')}
                                >
                                  <X size={14} strokeWidth={1.75} />
                                  Decline
                                </button>
                              </>
                            ) : (
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => cancelAttendanceCorrection(req.id)}
                              >
                                Withdraw
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          );
        })()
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
                <X size={16} strokeWidth={1.5} />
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="field-label tabular-nums">
                        Working sessions (24h) · Total:{' '}
                        <span style={{ color: '#ffffff' }}>
                          {formatMinutesDuration(
                            calcRecordWorkedMinutes({ sessions: formSessions })
                          )}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setFormSessions((prev) => [
                            ...prev,
                            { checkIn: '14:00', checkOut: '18:30' },
                          ])
                        }
                      >
                        <Plus size={14} strokeWidth={1.5} />
                        Add session
                      </button>
                    </div>
                    {formSessions.map((sess, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr auto',
                          gap: 8,
                          alignItems: 'end',
                        }}
                      >
                        <div className="field-group">
                          <label className="field-label">In (24h)</label>
                          <input
                            className="input"
                            type="time"
                            value={sess.checkIn}
                            onChange={(e) =>
                              setFormSessions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, checkIn: e.target.value } : item
                                )
                              )
                            }
                          />
                        </div>
                        <div className="field-group">
                          <label className="field-label">Out (24h)</label>
                          <input
                            className="input"
                            type="time"
                            value={sess.checkOut ?? ''}
                            onChange={(e) =>
                              setFormSessions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, checkOut: e.target.value || undefined }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                        {formSessions.length > 1 && (
                          <button
                            type="button"
                            className="btn-icon danger"
                            onClick={() =>
                              setFormSessions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove session"
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Note</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Reason for adjustment"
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
                <X size={16} strokeWidth={1.5} />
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
                  <label className="field-label">Status for active staff</label>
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
                    placeholder="Offsite or schedule update"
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
        title="Delete attendance entry"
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

      {requestModalTarget && (
        <AttendanceEditRequestModal
          initialRecord={requestModalTarget.record}
          initialDate={requestModalTarget.date}
          onClose={() => setRequestModalTarget(null)}
        />
      )}
    </>
  );
};
