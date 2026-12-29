import React, { useMemo, useState } from 'react';
import { Check, Edit2, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { LeaveBalance, LeaveRequest, LeaveStatus, LeaveType, StaffMember } from '../types';
import { calculateLeaveDays, formatDate, getTodayISO } from '../utils/format';

const LEAVE_TYPES: LeaveType[] = [
  'Casual Leave',
  'Sick Leave',
  'Earned Leave',
  'Unpaid Leave',
];

export const LeaveView: React.FC = () => {
  const {
    currentUser,
    staff,
    leaveRequests,
    holidays,
    applyLeave,
    cancelLeaveRequest,
    reviewLeaveRequest,
    updateLeaveRequestAdmin,
    updateStaffLeaveBalances,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';
  const [activeSubTab, setActiveSubTab] = useState<'requests' | 'balances'>('requests');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LeaveStatus>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Apply Leave Modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyType, setApplyType] = useState<LeaveType>('Casual Leave');
  const [applyStart, setApplyStart] = useState(getTodayISO());
  const [applyEnd, setApplyEnd] = useState(getTodayISO());
  const [applyHalfDay, setApplyHalfDay] = useState(false);
  const [applyReason, setApplyReason] = useState('');
  const [applyError, setApplyError] = useState('');

  // Admin Review / Edit Leave Modal
  const [editReq, setEditReq] = useState<LeaveRequest | null>(null);
  const [editType, setEditType] = useState<LeaveType>('Casual Leave');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editHalfDay, setEditHalfDay] = useState(false);
  const [editStatus, setEditStatus] = useState<LeaveStatus>('Pending');
  const [editReason, setEditReason] = useState('');
  const [editNote, setEditNote] = useState('');

  // Admin Balance Editor Modal
  const [balanceStaff, setBalanceStaff] = useState<StaffMember | null>(null);
  const [balForm, setBalForm] = useState<LeaveBalance>({
    casual: 0,
    sick: 0,
    earned: 0,
  });

  // Cancel confirmation
  const [cancelTarget, setCancelTarget] = useState<LeaveRequest | null>(null);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const leavePreview = useMemo(
    () => calculateLeaveDays(applyStart, applyHalfDay ? applyStart : applyEnd, applyHalfDay, holidays),
    [applyStart, applyEnd, applyHalfDay, holidays]
  );

  const filteredRequests = useMemo(() => {
    return leaveRequests
      .filter((r) => {
        if (!isAdmin && r.staffId !== currentUser?.id) return false;
        if (isAdmin && employeeFilter !== 'ALL' && r.staffId !== employeeFilter)
          return false;
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (search.trim()) {
          const emp = staffMap.get(r.staffId);
          const hay = `${emp?.name ?? ''} ${r.type} ${r.reason} ${r.id}`.toLowerCase();
          if (!hay.includes(search.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }, [
    leaveRequests,
    isAdmin,
    currentUser,
    employeeFilter,
    statusFilter,
    search,
    staffMap,
  ]);

  if (!currentUser) return null;

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError('');
    const res = applyLeave({
      staffId: currentUser.id,
      type: applyType,
      startDate: applyStart,
      endDate: applyHalfDay ? applyStart : applyEnd,
      halfDay: applyHalfDay,
      reason: applyReason,
    });
    if (!res.ok) {
      setApplyError(res.error ?? 'Failed to submit leave request.');
      return;
    }
    setApplyOpen(false);
    setApplyReason('');
  };

  const openEditRequest = (req: LeaveRequest) => {
    setEditReq(req);
    setEditType(req.type);
    setEditStart(req.startDate);
    setEditEnd(req.endDate);
    setEditHalfDay(req.halfDay);
    setEditStatus(req.status);
    setEditReason(req.reason);
    setEditNote(req.adminNote ?? '');
  };

  const handleSaveEditRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editReq) return;
    updateLeaveRequestAdmin({
      ...editReq,
      type: editType,
      startDate: editStart,
      endDate: editHalfDay ? editStart : editEnd,
      halfDay: editHalfDay,
      status: editStatus,
      reason: editReason,
      adminNote: editNote.trim() || undefined,
    });
    setEditReq(null);
  };

  const openBalanceModal = (member: StaffMember) => {
    setBalanceStaff(member);
    setBalForm({ ...member.leaveBalances });
  };

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceStaff) return;
    updateStaffLeaveBalances(balanceStaff.id, balForm);
    setBalanceStaff(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">
            {isAdmin ? 'Leave Management' : 'My Leave & Balances'}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Approve, reject, or edit team leave requests and adjust employee leave balances.'
              : 'View your leave quota, apply for time off, and track request approvals.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isAdmin && (
            <div
              style={{
                display: 'inline-flex',
                backgroundColor: '#0e0e0e',
                border: '1px solid var(--ps-border)',
                borderRadius: 8,
                padding: 3,
                gap: 3,
              }}
            >
              <button
                className={`btn btn-sm ${activeSubTab === 'requests' ? 'btn-primary' : ''}`}
                style={
                  activeSubTab !== 'requests'
                    ? { background: 'transparent', color: 'var(--ps-text-muted)' }
                    : undefined
                }
                onClick={() => setActiveSubTab('requests')}
              >
                Leave Requests
              </button>
              <button
                className={`btn btn-sm ${activeSubTab === 'balances' ? 'btn-primary' : ''}`}
                style={
                  activeSubTab !== 'balances'
                    ? { background: 'transparent', color: 'var(--ps-text-muted)' }
                    : undefined
                }
                onClick={() => setActiveSubTab('balances')}
              >
                <SlidersHorizontal size={14} />
                Team Balances
              </button>
            </div>
          )}
          <button
            className="btn btn-primary"
            onClick={() => {
              setApplyError('');
              setApplyStart(getTodayISO());
              setApplyEnd(getTodayISO());
              setApplyHalfDay(false);
              setApplyOpen(true);
            }}
          >
            <Plus size={16} />
            Apply for Leave
          </button>
        </div>
      </div>

      {/* Personal Leave Balance Cards (Always shown for Staff; also helpful for Admin) */}
      <div className="grid-3">
        {[
          {
            label: 'Casual Leave (CL)',
            value: currentUser.leaveBalances.casual,
            max: 12,
            color: 'var(--ps-accent)',
          },
          {
            label: 'Sick Leave (SL)',
            value: currentUser.leaveBalances.sick,
            max: 8,
            color: 'var(--ps-green)',
          },
          {
            label: 'Earned / Privilege Leave (EL)',
            value: currentUser.leaveBalances.earned,
            max: 15,
            color: 'var(--ps-blue)',
          },
        ].map((item) => {
          const pct = Math.min(100, Math.round((item.value / item.max) * 100));
          return (
            <div key={item.label} className="stat-card">
              <div className="stat-card-label">
                <span>{item.label}</span>
                <span className="tabular-nums" style={{ color: item.color }}>
                  {item.value} / {item.max} days
                </span>
              </div>
              <div className="stat-card-value tabular-nums">{item.value} days</div>
              <div
                style={{
                  height: 6,
                  borderRadius: 4,
                  backgroundColor: '#252525',
                  overflow: 'hidden',
                  marginTop: 4,
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    backgroundColor: item.color,
                    borderRadius: 4,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {activeSubTab === 'requests' ? (
        <>
          <div className="filter-bar">
            {isAdmin && (
              <select
                className="select"
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                style={{ width: 'auto', minWidth: 180 }}
              >
                <option value="ALL">All Employees</option>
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
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LeaveStatus)}
              style={{ width: 'auto', minWidth: 150 }}
            >
              <option value="ALL">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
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
                placeholder="Search reason, type, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
            </div>
          </div>

          <div className="panel" style={{ overflow: 'hidden' }}>
            <div className="table-wrap">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    {isAdmin && <th>Employee</th>}
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Reason &amp; Remarks</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 8 : 7}
                        style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                      >
                        No leave requests found.
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((req) => {
                      const emp = staffMap.get(req.staffId);
                      return (
                        <tr key={req.id}>
                          <td className="font-accent tabular-nums" style={{ fontWeight: 700, color: '#fff' }}>
                            {req.id}
                          </td>
                          {isAdmin && (
                            <td>
                              <div style={{ fontWeight: 700, color: '#fff' }}>
                                {emp?.name ?? req.staffId}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>
                                {emp?.department}
                              </div>
                            </td>
                          )}
                          <td>{req.type}</td>
                          <td className="tabular-nums">
                            <div>
                              {formatDate(req.startDate)}
                              {req.endDate !== req.startDate
                                ? ` – ${formatDate(req.endDate)}`
                                : ''}
                            </div>
                            {req.halfDay && (
                              <span style={{ fontSize: 11, color: 'var(--ps-accent)' }}>
                                Half Day
                              </span>
                            )}
                          </td>
                          <td className="font-accent tabular-nums" style={{ fontWeight: 700 }}>
                            {req.days}
                          </td>
                          <td style={{ maxWidth: 280 }}>
                            <div style={{ fontSize: 13 }}>{req.reason}</div>
                            {req.adminNote && (
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: 'var(--ps-text-muted)',
                                  marginTop: 3,
                                }}
                              >
                                Admin: {req.adminNote}
                              </div>
                            )}
                          </td>
                          <td>
                            <StatusBadge status={req.status} />
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              {isAdmin && req.status === 'Pending' && (
                                <>
                                  <button
                                    className="btn btn-primary btn-sm"
                                    style={{ padding: '6px 10px' }}
                                    onClick={() =>
                                      reviewLeaveRequest(req.id, 'Approved', 'Approved')
                                    }
                                    title="Approve"
                                  >
                                    <Check size={13} />
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    style={{ padding: '6px 10px' }}
                                    onClick={() =>
                                      reviewLeaveRequest(req.id, 'Rejected', 'Declined')
                                    }
                                    title="Reject"
                                  >
                                    <X size={13} />
                                  </button>
                                </>
                              )}
                              {isAdmin && (
                                <button
                                  className="btn-icon"
                                  onClick={() => openEditRequest(req)}
                                  title="Edit request"
                                >
                                  <Edit2 size={14} />
                                </button>
                              )}
                              {(isAdmin || req.status === 'Pending') && (
                                <button
                                  className="btn-icon danger"
                                  onClick={() => setCancelTarget(req)}
                                  title={isAdmin ? 'Delete request' : 'Cancel request'}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Admin Leave Balances Table */
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Casual Leave</th>
                  <th>Sick Leave</th>
                  <th>Earned Leave</th>
                  <th>Total Available</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => {
                  const total =
                    member.leaveBalances.casual +
                    member.leaveBalances.sick +
                    member.leaveBalances.earned;
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>
                          {member.id} • {member.designation}
                        </div>
                      </td>
                      <td>{member.department}</td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 700 }}>
                        {member.leaveBalances.casual} days
                      </td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 700 }}>
                        {member.leaveBalances.sick} days
                      </td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 700 }}>
                        {member.leaveBalances.earned} days
                      </td>
                      <td
                        className="font-accent tabular-nums"
                        style={{ fontWeight: 700, color: 'var(--ps-accent)' }}
                      >
                        {total} days
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openBalanceModal(member)}
                        >
                          <Edit2 size={13} />
                          Edit Balances
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Apply for Leave Modal */}
      {applyOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Apply for Leave</h3>
              <button className="btn-icon" onClick={() => setApplyOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleApplySubmit}>
              <div className="modal-body">
                {applyError && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--ps-red-tint)',
                      color: '#ffb4b4',
                      fontSize: 13,
                    }}
                  >
                    {applyError}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Leave Type</label>
                  <select
                    className="select"
                    value={applyType}
                    onChange={(e) => setApplyType(e.target.value as LeaveType)}
                  >
                    {LEAVE_TYPES.map((lt) => (
                      <option key={lt} value={lt}>
                        {lt}
                      </option>
                    ))}
                  </select>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={applyHalfDay}
                    onChange={(e) => setApplyHalfDay(e.target.checked)}
                    style={{ accentColor: 'var(--ps-accent)', width: 16, height: 16 }}
                  />
                  Request Half Day (0.5 day)
                </label>

                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Start Date</label>
                    <input
                      className="input"
                      type="date"
                      value={applyStart}
                      onChange={(e) => {
                        setApplyStart(e.target.value);
                        if (e.target.value > applyEnd) setApplyEnd(e.target.value);
                      }}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">End Date</label>
                    <input
                      className="input"
                      type="date"
                      value={applyHalfDay ? applyStart : applyEnd}
                      disabled={applyHalfDay}
                      min={applyStart}
                      onChange={(e) => setApplyEnd(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#121212',
                    border: '1px solid var(--ps-border)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    fontSize: 12.5,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ color: 'var(--ps-text-muted)' }}>
                    Chargeable working days (excludes weekends &amp; holidays)
                  </span>
                  <strong className="font-accent tabular-nums" style={{ color: 'var(--ps-accent)' }}>
                    {leavePreview.days} day{leavePreview.days === 1 ? '' : 's'}
                  </strong>
                </div>

                {leavePreview.excludedHolidays.length > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--ps-green)' }}>
                    Excluded company holiday(s):{' '}
                    {leavePreview.excludedHolidays.map((h) => h.name).join(', ')}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Reason</label>
                  <textarea
                    className="textarea"
                    placeholder="Mention reason and any handoff notes..."
                    value={applyReason}
                    onChange={(e) => setApplyReason(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setApplyOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Leave Modal */}
      {editReq && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Request ({editReq.id})</h3>
              <button className="btn-icon" onClick={() => setEditReq(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEditRequest}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Leave Type</label>
                    <select
                      className="select"
                      value={editType}
                      onChange={(e) => setEditType(e.target.value as LeaveType)}
                    >
                      {LEAVE_TYPES.map((lt) => (
                        <option key={lt} value={lt}>
                          {lt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Approval Status</label>
                    <select
                      className="select"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as LeaveStatus)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Start Date</label>
                    <input
                      className="input"
                      type="date"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">End Date</label>
                    <input
                      className="input"
                      type="date"
                      value={editHalfDay ? editStart : editEnd}
                      disabled={editHalfDay}
                      onChange={(e) => setEditEnd(e.target.value)}
                    />
                  </div>
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={editHalfDay}
                    onChange={(e) => setEditHalfDay(e.target.checked)}
                    style={{ accentColor: 'var(--ps-accent)', width: 16, height: 16 }}
                  />
                  Half Day
                </label>
                <div className="field-group">
                  <label className="field-label">Employee Reason</label>
                  <textarea
                    className="textarea"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Admin Remarks</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Optional approval/rejection note"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditReq(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save &amp; Sync
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Balance Modal */}
      {balanceStaff && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Balances — {balanceStaff.name}</h3>
              <button className="btn-icon" onClick={() => setBalanceStaff(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveBalance}>
              <div className="modal-body">
                <div className="field-group">
                  <label className="field-label">Casual Leave (days)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.5"
                    min="0"
                    value={balForm.casual}
                    onChange={(e) =>
                      setBalForm((b) => ({ ...b, casual: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Sick Leave (days)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.5"
                    min="0"
                    value={balForm.sick}
                    onChange={(e) =>
                      setBalForm((b) => ({ ...b, sick: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Earned Leave (days)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.5"
                    min="0"
                    value={balForm.earned}
                    onChange={(e) =>
                      setBalForm((b) => ({ ...b, earned: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setBalanceStaff(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Balances
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={isAdmin ? 'Delete Leave Request?' : 'Cancel Leave Request?'}
        description={`Remove leave request ${cancelTarget?.id} (${cancelTarget?.type})?`}
        confirmLabel={isAdmin ? 'Delete Request' : 'Cancel Request'}
        danger={true}
        onConfirm={() => {
          if (cancelTarget) cancelLeaveRequest(cancelTarget.id);
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};
