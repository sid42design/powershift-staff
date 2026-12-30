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
      setApplyError(res.error ?? 'Could not submit leave request. Check dates and balance.');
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
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isAdmin ? 'Leave management' : 'Leave & balances'}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Review time-off requests and adjust employee leave balances'
              : 'Check your available balance, request leave, and track approvals'}
          </p>
        </div>
        <div className="page-actions">
          {isAdmin && (
            <div className="tab-strip">
              <button
                className={`tab-btn ${activeSubTab === 'requests' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('requests')}
              >
                Requests
              </button>
              <button
                className={`tab-btn ${activeSubTab === 'balances' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('balances')}
              >
                <SlidersHorizontal size={14} strokeWidth={1.6} />
                Team balances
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
            <Plus size={16} strokeWidth={1.6} />
            Request leave
          </button>
        </div>
      </div>

      {/* Distinct Balance Strip Band */}
      <section className="section-band" aria-label="Leave balances">
        <div className="metric-strip cols-3">
          {[
            {
              label: 'Casual leave',
              value: currentUser.leaveBalances.casual,
              max: 12,
              color: 'var(--ps-accent)',
            },
            {
              label: 'Sick leave',
              value: currentUser.leaveBalances.sick,
              max: 8,
              color: 'var(--ps-green)',
            },
            {
              label: 'Earned leave',
              value: currentUser.leaveBalances.earned,
              max: 15,
              color: 'var(--ps-blue)',
            },
          ].map((item) => {
            const pct = Math.min(100, Math.round((item.value / item.max) * 100));
            return (
              <div key={item.label} className="metric-cell">
                <div className="metric-label">
                  <span>{item.label}</span>
                  <span className="tabular-nums" style={{ color: item.color }}>
                    {item.value} / {item.max}
                  </span>
                </div>
                <div className="metric-value tabular-nums">{item.value} days</div>
                <div
                  style={{
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    overflow: 'hidden',
                    marginTop: 4,
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {activeSubTab === 'requests' ? (
        <section className="section-block" style={{ gap: 16 }}>
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-dot" />
              Leave requests
            </h2>
            <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
              {filteredRequests.length} request{filteredRequests.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="filter-row">
            {isAdmin && (
              <select
                className="select filter-control"
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                aria-label="Filter by employee"
              >
                <option value="ALL">All employees</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            )}

            <select
              className="select filter-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LeaveStatus)}
              aria-label="Filter by status"
            >
              <option value="ALL">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <div className="filter-search">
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
                placeholder="Search requests"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
            </div>
          </div>

          {/* Desktop Table */}
          <div className="table-wrap desktop-table-only">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Request</th>
                  {isAdmin && <th>Employee</th>}
                  <th>Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Reason &amp; remarks</th>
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
                      No leave requests match the selected filters
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => {
                    const emp = staffMap.get(req.staffId);
                    return (
                      <tr key={req.id}>
                        <td className="font-accent tabular-nums" style={{ fontWeight: 600, color: '#fff' }}>
                          {req.id}
                        </td>
                        {isAdmin && (
                          <td>
                            <div style={{ fontWeight: 600, color: '#fff' }}>
                              {emp?.name ?? req.staffId}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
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
                            <span style={{ fontSize: 11.5, color: 'var(--ps-accent)' }}>
                              Half day
                            </span>
                          )}
                        </td>
                        <td className="font-accent tabular-nums" style={{ fontWeight: 600 }}>
                          {req.days}
                        </td>
                        <td style={{ maxWidth: 280 }}>
                          <div style={{ fontSize: 13 }}>{req.reason}</div>
                          {req.adminNote && (
                            <div
                              style={{
                                fontSize: 12,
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
                                  aria-label="Approve request"
                                >
                                  <Check size={13} strokeWidth={1.8} />
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  style={{ padding: '6px 10px' }}
                                  onClick={() =>
                                    reviewLeaveRequest(req.id, 'Rejected', 'Declined')
                                  }
                                  title="Decline"
                                  aria-label="Decline request"
                                >
                                  <X size={13} strokeWidth={1.8} />
                                </button>
                              </>
                            )}
                            {isAdmin && (
                              <button
                                className="btn-icon"
                                onClick={() => openEditRequest(req)}
                                title="Edit request"
                                aria-label="Edit request"
                              >
                                <Edit2 size={14} strokeWidth={1.6} />
                              </button>
                            )}
                            {(isAdmin || req.status === 'Pending') && (
                              <button
                                className="btn-icon danger"
                                onClick={() => setCancelTarget(req)}
                                title={isAdmin ? 'Delete request' : 'Withdraw request'}
                                aria-label={isAdmin ? 'Delete request' : 'Withdraw request'}
                              >
                                <Trash2 size={14} strokeWidth={1.6} />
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

          {/* Mobile Stacked Leave List */}
          <div className="mobile-row-list">
            {filteredRequests.length === 0 ? (
              <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--ps-text-muted)' }}>
                No leave requests match these filters
              </div>
            ) : (
              filteredRequests.map((req) => {
                const emp = staffMap.get(req.staffId);
                return (
                  <div key={req.id} className="mobile-row-item">
                    <div className="mobile-row-top">
                      <div>
                        <div style={{ fontWeight: 600, color: '#fff' }}>
                          {isAdmin ? emp?.name ?? req.staffId : req.type}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {isAdmin ? `${req.type} · ${req.id}` : req.id}
                        </div>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>

                    <div className="mobile-row-meta">
                      <div>
                        <div style={{ color: 'var(--ps-text-dim)', fontSize: 11.5 }}>Dates</div>
                        <div className="tabular-nums" style={{ color: '#fff' }}>
                          {formatDate(req.startDate)}
                          {req.endDate !== req.startDate ? ` – ${formatDate(req.endDate)}` : ''}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--ps-text-dim)', fontSize: 11.5 }}>Duration</div>
                        <div className="tabular-nums" style={{ color: 'var(--ps-accent)', fontWeight: 600 }}>
                          {req.days} day{req.days === 1 ? '' : 's'}
                          {req.halfDay ? ' (Half)' : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                      {req.reason}
                    </div>
                    {req.adminNote && (
                      <div style={{ fontSize: 12, color: 'var(--ps-text-dim)' }}>
                        Admin: {req.adminNote}
                      </div>
                    )}

                    {(isAdmin || req.status === 'Pending') && (
                      <div className="mobile-row-actions">
                        {isAdmin && req.status === 'Pending' && (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => reviewLeaveRequest(req.id, 'Approved', 'Approved')}
                            >
                              <Check size={13} strokeWidth={1.8} />
                              Approve
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => reviewLeaveRequest(req.id, 'Rejected', 'Declined')}
                            >
                              <X size={13} strokeWidth={1.8} />
                              Decline
                            </button>
                          </>
                        )}
                        {isAdmin && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditRequest(req)}
                          >
                            <Edit2 size={13} strokeWidth={1.6} />
                            Edit
                          </button>
                        )}
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--ps-red)' }}
                          onClick={() => setCancelTarget(req)}
                        >
                          <Trash2 size={13} strokeWidth={1.6} />
                          {isAdmin ? 'Delete' : 'Withdraw'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      ) : (
        /* Admin Leave Balances */
        <section className="section-block" style={{ gap: 16 }}>
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-dot" />
              Team leave balances
            </h2>
          </div>

          <div className="table-wrap desktop-table-only">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Casual leave</th>
                  <th>Sick leave</th>
                  <th>Earned leave</th>
                  <th>Total remaining</th>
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
                        <div style={{ fontWeight: 600, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {member.id} · {member.designation}
                        </div>
                      </td>
                      <td>{member.department}</td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 600 }}>
                        {member.leaveBalances.casual} days
                      </td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 600 }}>
                        {member.leaveBalances.sick} days
                      </td>
                      <td className="font-accent tabular-nums" style={{ fontWeight: 600 }}>
                        {member.leaveBalances.earned} days
                      </td>
                      <td
                        className="font-accent tabular-nums"
                        style={{ fontWeight: 600, color: 'var(--ps-accent)' }}
                      >
                        {total} days
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openBalanceModal(member)}
                        >
                          <Edit2 size={13} strokeWidth={1.6} />
                          Adjust
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Balances List */}
          <div className="mobile-row-list">
            {staff.map((member) => {
              const total =
                member.leaveBalances.casual +
                member.leaveBalances.sick +
                member.leaveBalances.earned;
              return (
                <div key={member.id} className="mobile-row-item">
                  <div className="mobile-row-top">
                    <div>
                      <div style={{ fontWeight: 600, color: '#fff' }}>{member.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {member.department}
                      </div>
                    </div>
                    <strong className="font-accent tabular-nums" style={{ color: 'var(--ps-accent)' }}>
                      {total} days
                    </strong>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                    CL {member.leaveBalances.casual} · SL {member.leaveBalances.sick} · EL{' '}
                    {member.leaveBalances.earned}
                  </div>
                  <div className="mobile-row-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openBalanceModal(member)}
                    >
                      <Edit2 size={13} strokeWidth={1.6} />
                      Adjust balances
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Apply for Leave Modal */}
      {applyOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Request leave</h3>
              <button className="btn-icon" onClick={() => setApplyOpen(false)} aria-label="Close">
                <X size={16} strokeWidth={1.6} />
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
                      color: '#ffd0d0',
                      fontSize: 13,
                    }}
                  >
                    {applyError}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Leave type</label>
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
                  Request half day (0.5 day)
                </label>

                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Start date</label>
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
                    <label className="field-label">End date</label>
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
                    borderTop: '1px solid var(--ps-hairline)',
                    borderBottom: '1px solid var(--ps-hairline)',
                    padding: '10px 0',
                    fontSize: 12.5,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ color: 'var(--ps-text-muted)' }}>
                    Working days counted (excludes weekends and holidays)
                  </span>
                  <strong className="font-accent tabular-nums" style={{ color: 'var(--ps-accent)' }}>
                    {leavePreview.days} day{leavePreview.days === 1 ? '' : 's'}
                  </strong>
                </div>

                {leavePreview.excludedHolidays.length > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--ps-green)' }}>
                    Excluded company holidays:{' '}
                    {leavePreview.excludedHolidays.map((h) => h.name).join(', ')}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label">Reason &amp; handoff</label>
                  <textarea
                    className="textarea"
                    placeholder="Brief reason and who is covering your tasks"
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
                  Submit request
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
              <h3 className="modal-title">Edit leave request · {editReq.id}</h3>
              <button className="btn-icon" onClick={() => setEditReq(null)} aria-label="Close">
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>
            <form onSubmit={handleSaveEditRequest}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Leave type</label>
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
                    <label className="field-label">Status</label>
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
                    <label className="field-label">Start date</label>
                    <input
                      className="input"
                      type="date"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">End date</label>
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
                  Half day
                </label>
                <div className="field-group">
                  <label className="field-label">Employee reason</label>
                  <textarea
                    className="textarea"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Admin note</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Optional note for the employee"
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
                  Save changes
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
              <h3 className="modal-title">Adjust leave balances · {balanceStaff.name}</h3>
              <button className="btn-icon" onClick={() => setBalanceStaff(null)} aria-label="Close">
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>
            <form onSubmit={handleSaveBalance}>
              <div className="modal-body">
                <div className="field-group">
                  <label className="field-label">Casual leave (days)</label>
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
                  <label className="field-label">Sick leave (days)</label>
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
                  <label className="field-label">Earned leave (days)</label>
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
                  Save balances
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={isAdmin ? 'Delete leave request?' : 'Withdraw leave request?'}
        description={`Remove leave request ${cancelTarget?.id} (${cancelTarget?.type}) from the schedule.`}
        confirmLabel={isAdmin ? 'Delete request' : 'Withdraw request'}
        danger={true}
        onConfirm={() => {
          if (cancelTarget) cancelLeaveRequest(cancelTarget.id);
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </>
  );
};
