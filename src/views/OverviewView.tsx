import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  Edit2,
  Eye,
  EyeOff,
  LogIn,
  LogOut as LogOutIcon,
  X,
} from 'lucide-react';
import type { NavOptions } from '../App';
import type { NavTab } from '../components/Layout';
import { AttendanceEditRequestModal } from '../components/AttendanceEditRequestModal';
import { PayslipModal } from '../components/PayslipModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { AttendanceRecord, PayrollEntry } from '../types';
import {
  calcRecordDuration,
  calcRecordWorkedMinutes,
  formatDate,
  formatINR,
  formatMinutesDuration,
  formatMonthLabel,
  formatSessionsSummary,
  getTodayISO,
  isRecordActive,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';

interface OverviewViewProps {
  onNavigate: (tab: NavTab, options?: NavOptions) => void;
}

const STANDARD_DAY_MINUTES = 480; // 8h workday target

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    isAdminView,
    staff,
    attendance,
    attendanceCorrections,
    leaveRequests,
    holidays,
    payroll,
    clockIn,
    clockOut,
    reviewLeaveRequest,
    reviewAttendanceCorrection,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [selectedSlip, setSelectedSlip] = useState<PayrollEntry | null>(null);
  const [showSalary, setShowSalary] = useState(false);
  const [timeEditTarget, setTimeEditTarget] = useState<{
    record: AttendanceRecord | null;
    date: string;
  } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const todayISO = getTodayISO();
  const currentMonth = todayISO.slice(0, 7);

  const todayHoliday = holidays.find((h) => h.date === todayISO);

  const upcomingHolidays = holidays
    .filter((h) => h.date >= todayISO)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  if (!currentUser) return null;

  const isAdmin = isAdminView;
  const myTodayRecord = attendance.find(
    (a) => a.staffId === currentUser.id && a.date === todayISO
  );
  const myActiveNow = isRecordActive(myTodayRecord);
  const myWorkedMins = calcRecordWorkedMinutes(myTodayRecord);
  const myTodayWorked = myWorkedMins > 0 ? formatMinutesDuration(myWorkedMins) : '0h 00m';
  const myProgressPct = Math.min(
    100,
    Math.round((myWorkedMins / STANDARD_DAY_MINUTES) * 100)
  );

  const myMonthAttendance = attendance.filter(
    (a) => a.staffId === currentUser.id && a.date.startsWith(currentMonth)
  );
  const myPresentCount = myMonthAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late'
  ).length;
  const myLateCount = myMonthAttendance.filter((a) => a.status === 'Late').length;
  const myLatestSlip = payroll
    .filter((p) => p.staffId === currentUser.id)
    .sort((a, b) => b.month.localeCompare(a.month))[0];

  const myPendingCorrectionDates = new Set(
    attendanceCorrections
      .filter((r) => r.staffId === currentUser.id && r.status === 'Pending')
      .map((r) => r.date)
  );

  // Admin computations
  const activeStaff = staff.filter((s) => s.status === 'Active');
  const todayRecordsMap = new Map(
    attendance.filter((a) => a.date === todayISO).map((a) => [a.staffId, a])
  );
  const pendingLeaves = leaveRequests.filter((r) => r.status === 'Pending');
  const pendingCorrections = attendanceCorrections.filter((r) => r.status === 'Pending');
  const monthPayroll = payroll.filter((p) => p.month === currentMonth);
  const monthNetTotal = monthPayroll.reduce((sum, p) => sum + p.netPay, 0);
  const monthPaidCount = monthPayroll.filter((p) => p.paymentStatus === 'Paid').length;

  const statusBreakdown = activeStaff.reduce(
    (acc, member) => {
      const st = todayRecordsMap.get(member.id)?.status;
      if (st === 'Present') acc.present++;
      else if (st === 'Late' || st === 'Half Day') acc.partial++;
      else if (st === 'On Leave') acc.onLeave++;
      else acc.unmarked++;
      return acc;
    },
    { present: 0, partial: 0, onLeave: 0, unmarked: 0 }
  );
  const presentToday = statusBreakdown.present + statusBreakdown.partial;
  const totalTeam = Math.max(1, activeStaff.length);

  const liveClock24Str = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  if (!isAdmin) {
    // STAFF OVERVIEW
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">My workspace</h1>
            <p className="page-subtitle tabular-nums">
              {formatDate(todayISO)} · {currentUser.location}
            </p>
          </div>
          <div className="page-actions">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('leave')}
            >
              Request leave
              <ArrowRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="overview-top-stack">
          {/* Daily Shift Console (24hr live clock + total worked hours) */}
          <section className="shift-console-band" aria-label="Daily attendance clock">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: myActiveNow ? 'var(--ps-accent)' : 'var(--ps-text-muted)',
                  }}
                >
                  <span className={`live-dot ${myActiveNow ? '' : 'idle'}`} />
                  <span>{myActiveNow ? 'In shift' : 'Off shift'}</span>
                </div>

                <div
                  className="font-accent tabular-nums"
                  style={{
                    fontSize: 32,
                    fontWeight: 500,
                    color: '#ffffff',
                    marginTop: 8,
                    lineHeight: 1.1,
                  }}
                >
                  {liveClock24Str}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginTop: 12,
                    fontSize: 13,
                    color: 'var(--ps-text-muted)',
                  }}
                >
                  {todayHoliday ? (
                    <StatusBadge status="Holiday" />
                  ) : myTodayRecord ? (
                    <StatusBadge status={myTodayRecord.status} />
                  ) : (
                    <span className="status-inline status-neutral">
                      <span className="status-inline-dot" aria-hidden="true" />
                      <span>Not clocked in</span>
                    </span>
                  )}

                  {(myTodayRecord || myWorkedMins > 0) && (
                    <span className="tabular-nums">
                      Worked today{' '}
                      <span style={{ color: '#ffffff', fontWeight: 500 }}>
                        {myWorkedMins > 0
                          ? myTodayWorked
                          : myActiveNow
                          ? 'In progress'
                          : '0h 00m'}
                      </span>
                    </span>
                  )}
                  {todayHoliday && <span>{todayHoliday.name}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {myActiveNow ? (
                  <button
                    className="btn btn-primary"
                    onClick={() => clockOut(currentUser.id)}
                  >
                    <LogOutIcon size={16} strokeWidth={1.5} />
                    Clock out
                  </button>
                ) : (
                  <button
                    className="btn btn-primary"
                    onClick={() => clockIn(currentUser.id)}
                  >
                    <LogIn size={16} strokeWidth={1.5} />
                    {myTodayRecord ? 'Clock in again' : 'Clock in'}
                  </button>
                )}
              </div>
            </div>

            {myTodayRecord && (
              <div className="hours-progress-wrap" aria-label="Daily worked hours">
                <div className="hours-progress-track">
                  <div
                    className="hours-progress-fill"
                    style={{ width: `${myProgressPct}%` }}
                  />
                </div>
                <div className="hours-progress-meta tabular-nums">
                  <span>Total worked {myTodayWorked}</span>
                  <span>8h 00m standard day</span>
                </div>
              </div>
            )}
          </section>

          {/* Monthly KPI Summary Band */}
          <section className="section-band" aria-label="Monthly summary">
            <div className="metric-strip cols-3">
              <button
                type="button"
                className="metric-cell metric-interactive"
                onClick={() => onNavigate('attendance')}
              >
                <div className="metric-label">
                  <span>{formatMonthLabel(currentMonth)}</span>
                  <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
                </div>
                <div className="metric-value tabular-nums">{myPresentCount} days</div>
                <div className="metric-sub">{myLateCount} late</div>
              </button>

              <button
                type="button"
                className="metric-cell metric-interactive"
                onClick={() => onNavigate('leave')}
              >
                <div className="metric-label">
                  <span>Leave balance</span>
                  <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
                </div>
                <div className="metric-value tabular-nums">
                  {currentUser.leaveBalances.casual +
                    currentUser.leaveBalances.sick +
                    currentUser.leaveBalances.earned}{' '}
                  days
                </div>
                <div className="leave-breakdown-list tabular-nums">
                  <span className="leave-breakdown-item">
                    <span
                      className="leave-breakdown-dot"
                      style={{ backgroundColor: '#ffffff' }}
                      aria-hidden="true"
                    />
                    Casual {currentUser.leaveBalances.casual}
                  </span>
                  <span className="leave-breakdown-item">
                    <span
                      className="leave-breakdown-dot"
                      style={{ backgroundColor: 'var(--ps-green)' }}
                      aria-hidden="true"
                    />
                    Sick {currentUser.leaveBalances.sick}
                  </span>
                  <span className="leave-breakdown-item">
                    <span
                      className="leave-breakdown-dot"
                      style={{ backgroundColor: 'var(--ps-blue)' }}
                      aria-hidden="true"
                    />
                    Earned {currentUser.leaveBalances.earned}
                  </span>
                </div>
              </button>

              <div className="metric-cell metric-interactive">
                <button
                  type="button"
                  className="metric-card-link"
                  onClick={() => onNavigate('payroll')}
                  aria-label="Open payslips"
                />
                <div className="metric-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    Latest net pay
                    <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
                  </span>
                  {myLatestSlip && (
                    <button
                      type="button"
                      className="visibility-toggle-btn"
                      onClick={() => setShowSalary((v) => !v)}
                      aria-label={showSalary ? 'Hide salary amount' : 'Show salary amount'}
                      aria-pressed={showSalary}
                      title={showSalary ? 'Hide amount' : 'Show amount'}
                    >
                      {showSalary ? (
                        <EyeOff size={15} strokeWidth={1.5} />
                      ) : (
                        <Eye size={15} strokeWidth={1.5} />
                      )}
                    </button>
                  )}
                </div>
                <div
                  className="metric-value tabular-nums"
                  style={{
                    color: myLatestSlip && !showSalary ? 'var(--ps-text-muted)' : undefined,
                  }}
                >
                  {myLatestSlip
                    ? showSalary
                      ? formatINR(myLatestSlip.netPay)
                      : '₹ •••••'
                    : '—'}
                </div>
                <div className="metric-sub">
                  {myLatestSlip
                    ? `${formatMonthLabel(myLatestSlip.month)} · ${myLatestSlip.paymentStatus}`
                    : 'No slip yet'}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Recent Attendance & Latest Payslip Split */}
        <div className="split-columns">
          <section className="section-block">
            <div className="section-head">
              <h2 className="section-title">Recent attendance</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('attendance')}
              >
                View all
              </button>
            </div>

            <div className="table-wrap desktop-table-only">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Hours worked</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }} aria-label="Edit time" />
                  </tr>
                </thead>
                <tbody>
                  {myMonthAttendance.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        style={{
                          textAlign: 'center',
                          padding: 28,
                          color: 'var(--ps-text-muted)',
                        }}
                      >
                        No attendance logged this month
                      </td>
                    </tr>
                  ) : (
                    myMonthAttendance
                      .slice()
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .slice(0, 6)
                      .map((rec) => {
                        const hasPendingEdit = myPendingCorrectionDates.has(rec.date);
                        return (
                          <tr key={rec.id}>
                            <td
                              className="tabular-nums"
                              style={{ color: '#fff', fontWeight: 500, whiteSpace: 'nowrap' }}
                            >
                              {formatDate(rec.date)}
                            </td>
                            <td
                              className="tabular-nums"
                              style={{ color: '#fff', whiteSpace: 'nowrap' }}
                            >
                              {calcRecordDuration(rec)}
                            </td>
                            <td>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <StatusBadge status={rec.status} />
                                {hasPendingEdit && (
                                  <span
                                    title="Time-edit request pending"
                                    style={{
                                      width: 6,
                                      height: 6,
                                      borderRadius: '50%',
                                      backgroundColor: 'var(--ps-accent)',
                                    }}
                                  />
                                )}
                              </div>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn-icon"
                                onClick={() =>
                                  setTimeEditTarget({ record: rec, date: rec.date })
                                }
                                title={
                                  hasPendingEdit
                                    ? 'Pending edit — submit another time edit'
                                    : 'Request login/logout time edit'
                                }
                                aria-label={`Request time edit for ${formatDate(rec.date)}`}
                                style={hasPendingEdit ? { color: 'var(--ps-accent)' } : undefined}
                              >
                                <Edit2 size={14} strokeWidth={1.5} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked rows */}
            <div className="mobile-row-list">
              {myMonthAttendance.length === 0 ? (
                <div style={{ padding: '20px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                  No attendance logged this month
                </div>
              ) : (
                myMonthAttendance
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 5)
                  .map((rec) => {
                    const hasPendingEdit = myPendingCorrectionDates.has(rec.date);
                    return (
                      <div key={rec.id} className="mobile-row-item">
                        <div className="mobile-row-top">
                          <span className="tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                            {formatDate(rec.date)}
                          </span>
                          <StatusBadge status={rec.status} />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                            Hours worked: <span style={{ color: '#fff' }}>{calcRecordDuration(rec)}</span>
                            {hasPendingEdit && (
                              <span style={{ color: 'var(--ps-accent)', marginLeft: 8 }}>
                                · Pending edit
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() =>
                              setTimeEditTarget({ record: rec, date: rec.date })
                            }
                            title={
                              hasPendingEdit
                                ? 'Pending edit — submit another time edit'
                                : 'Request login/logout time edit'
                            }
                            aria-label={`Request time edit for ${formatDate(rec.date)}`}
                            style={hasPendingEdit ? { color: 'var(--ps-accent)' } : undefined}
                          >
                            <Edit2 size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </section>

          <div
            className="split-col-secondary"
            style={{ display: 'flex', flexDirection: 'column', gap: 32 }}
          >
            {myLatestSlip && (
              <section className="section-block">
                <div className="section-head">
                  <h2 className="section-title">
                    Latest payslip · {formatMonthLabel(myLatestSlip.month)}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <StatusBadge status={myLatestSlip.paymentStatus} />
                    <button
                      type="button"
                      className="visibility-toggle-btn"
                      onClick={() => setShowSalary((v) => !v)}
                      aria-label={showSalary ? 'Hide payslip amounts' : 'Show payslip amounts'}
                      aria-pressed={showSalary}
                      title={showSalary ? 'Hide amounts' : 'Show amounts'}
                    >
                      {showSalary ? (
                        <EyeOff size={15} strokeWidth={1.5} />
                      ) : (
                        <Eye size={15} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                <div
                  className="payslip-summary-band"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 12,
                    marginTop: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Gross</div>
                    <div
                      className="font-accent tabular-nums"
                      style={{
                        fontSize: 16,
                        fontWeight: 500,
                        color: showSalary ? '#fff' : 'var(--ps-text-muted)',
                        marginTop: 4,
                      }}
                    >
                      {showSalary ? formatINR(myLatestSlip.grossEarnings) : '₹ •••••'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Deductions</div>
                    <div
                      className="font-accent tabular-nums"
                      style={{
                        fontSize: 16,
                        fontWeight: 500,
                        color: showSalary ? 'var(--ps-red)' : 'var(--ps-text-muted)',
                        marginTop: 4,
                      }}
                    >
                      {showSalary ? `−${formatINR(myLatestSlip.totalDeductions)}` : '₹ •••••'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Net pay</div>
                    <div
                      className="font-accent tabular-nums"
                      style={{
                        fontSize: 16,
                        fontWeight: 500,
                        color: showSalary ? '#fff' : 'var(--ps-text-muted)',
                        marginTop: 4,
                      }}
                    >
                      {showSalary ? formatINR(myLatestSlip.netPay) : '₹ •••••'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, paddingTop: 16, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadPayslipPDF(myLatestSlip, currentUser)}
                  >
                    <Download size={14} strokeWidth={1.5} />
                    Download PDF
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSelectedSlip(myLatestSlip)}
                  >
                    View payslip
                  </button>
                </div>
              </section>
            )}

            <section className="section-block">
              <div className="section-head">
                <h2 className="section-title">Upcoming holidays</h2>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => onNavigate('holidays')}
                >
                  View all
                </button>
              </div>
              <div className="hairline-list">
                {upcomingHolidays.length === 0 ? (
                  <div style={{ padding: '20px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                    No upcoming holidays
                  </div>
                ) : (
                  upcomingHolidays.map((h) => (
                    <div
                      key={h.id}
                      className="hairline-row"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13.5, color: '#fff' }}>
                          {h.name}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                          {formatDate(h.date)} · {h.location}
                        </div>
                      </div>
                      <StatusBadge status={h.type} />
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>

        <PayslipModal
          entry={selectedSlip}
          staff={currentUser}
          onClose={() => setSelectedSlip(null)}
        />

        {timeEditTarget && (
          <AttendanceEditRequestModal
            initialRecord={timeEditTarget.record}
            initialDate={timeEditTarget.date}
            onClose={() => setTimeEditTarget(null)}
          />
        )}
      </>
    );
  }

  // ADMIN OVERVIEW
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team overview</h1>
          <p className="page-subtitle tabular-nums">
            {formatDate(todayISO)} · {activeStaff.length} active staff
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('attendance')}
          >
            Attendance
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate('payroll')}
          >
            Run payroll
            <ArrowRight size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Admin KPI Band */}
      <section className="section-band" aria-label="Operations summary">
        <div className="metric-strip">
          <button
            type="button"
            className="metric-cell metric-interactive"
            onClick={() => onNavigate('staff')}
          >
            <div className="metric-label">
              <span>Active team</span>
              <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
            </div>
            <div className="metric-value tabular-nums">{activeStaff.length}</div>
            <div className="metric-sub">
              {presentToday} clocked in · {statusBreakdown.onLeave} on leave
            </div>
          </button>

          <button
            type="button"
            className="metric-cell metric-interactive"
            onClick={() =>
              onNavigate('leave', {
                leaveTab: 'requests',
                leaveStatus: pendingLeaves.length > 0 ? 'Pending' : 'ALL',
              })
            }
          >
            <div className="metric-label">
              <span>Pending leave</span>
              <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
            </div>
            <div className="metric-value tabular-nums">{pendingLeaves.length}</div>
            <div
              className="metric-sub"
              style={{
                color: pendingLeaves.length > 0 ? 'var(--ps-amber)' : undefined,
              }}
            >
              {pendingLeaves.length > 0 ? 'Awaiting review' : 'All reviewed'}
            </div>
          </button>

          <div className="metric-cell metric-interactive">
            <button
              type="button"
              className="metric-card-link"
              onClick={() => onNavigate('payroll', { payrollMonth: currentMonth })}
              aria-label="Open payroll register"
            />
            <div className="metric-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {formatMonthLabel(currentMonth)} payroll
                <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
              </span>
              <button
                type="button"
                className="visibility-toggle-btn"
                onClick={() => setShowSalary((v) => !v)}
                aria-label={showSalary ? 'Hide payroll total' : 'Show payroll total'}
                aria-pressed={showSalary}
                title={showSalary ? 'Hide amount' : 'Show amount'}
              >
                {showSalary ? (
                  <EyeOff size={15} strokeWidth={1.5} />
                ) : (
                  <Eye size={15} strokeWidth={1.5} />
                )}
              </button>
            </div>
            <div
              className="metric-value tabular-nums"
              style={{ color: !showSalary ? 'var(--ps-text-muted)' : undefined }}
            >
              {showSalary ? formatINR(monthNetTotal) : '₹ •••••'}
            </div>
            <div className="metric-sub">
              {monthPaidCount} paid · {monthPayroll.length} slips
            </div>
          </div>

          <button
            type="button"
            className="metric-cell metric-interactive"
            onClick={() => onNavigate('holidays')}
          >
            <div className="metric-label">
              <span>Next holiday</span>
              <ArrowUpRight size={14} strokeWidth={1.5} className="metric-link-chevron" />
            </div>
            <div className="metric-value tabular-nums">
              {upcomingHolidays[0] ? formatDate(upcomingHolidays[0].date) : '—'}
            </div>
            <div className="metric-sub">
              {upcomingHolidays[0] ? upcomingHolidays[0].name : 'None scheduled'}
            </div>
          </button>
        </div>
      </section>

      {/* Operations Split */}
      <div className="split-columns">
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">
              Today&apos;s attendance · {formatDate(todayISO)}
            </h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('attendance')}
            >
              Manage
            </button>
          </div>

          <div className="roster-ratio-bar" aria-hidden="true">
            {statusBreakdown.present > 0 && (
              <div
                style={{
                  width: `${(statusBreakdown.present / totalTeam) * 100}%`,
                  backgroundColor: 'var(--ps-green)',
                }}
              />
            )}
            {statusBreakdown.partial > 0 && (
              <div
                style={{
                  width: `${(statusBreakdown.partial / totalTeam) * 100}%`,
                  backgroundColor: 'var(--ps-amber)',
                }}
              />
            )}
            {statusBreakdown.onLeave > 0 && (
              <div
                style={{
                  width: `${(statusBreakdown.onLeave / totalTeam) * 100}%`,
                  backgroundColor: 'var(--ps-blue)',
                }}
              />
            )}
            {statusBreakdown.unmarked > 0 && (
              <div
                style={{
                  width: `${(statusBreakdown.unmarked / totalTeam) * 100}%`,
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                }}
              />
            )}
          </div>
          <div className="roster-ratio-legend tabular-nums">
            <span>{statusBreakdown.present} present</span>
            {statusBreakdown.partial > 0 && <span>{statusBreakdown.partial} late / half day</span>}
            {statusBreakdown.onLeave > 0 && <span>{statusBreakdown.onLeave} on leave</span>}
            {statusBreakdown.unmarked > 0 && <span>{statusBreakdown.unmarked} not clocked in</span>}
          </div>

          <div className="table-wrap desktop-table-only">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Hours worked</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((member) => {
                  const rec = todayRecordsMap.get(member.id);
                  return (
                    <tr
                      key={member.id}
                      className="clickable-row"
                      tabIndex={0}
                      onClick={() =>
                        onNavigate('attendance', { attendanceEmployeeId: member.id })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onNavigate('attendance', { attendanceEmployeeId: member.id });
                        }
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 500, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {member.department}
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ color: '#fff', whiteSpace: 'nowrap' }}>
                        {calcRecordDuration(rec)}
                      </td>
                      <td>
                        {rec ? (
                          <StatusBadge status={rec.status} />
                        ) : todayHoliday ? (
                          <StatusBadge status="Holiday" />
                        ) : (
                          <span className="status-inline status-neutral">
                            <span className="status-inline-dot" aria-hidden="true" />
                            <span>Not clocked in</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Attendance Roster */}
          <div className="mobile-row-list">
            {activeStaff.map((member) => {
              const rec = todayRecordsMap.get(member.id);
              return (
                <div
                  key={member.id}
                  className="mobile-row-item clickable-row"
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    onNavigate('attendance', { attendanceEmployeeId: member.id })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('attendance', { attendanceEmployeeId: member.id });
                    }
                  }}
                >
                  <div className="mobile-row-top">
                    <div>
                      <div style={{ fontWeight: 500, color: '#fff' }}>{member.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {member.department} · {calcRecordDuration(rec)}
                      </div>
                    </div>
                    {rec ? (
                      <StatusBadge status={rec.status} />
                    ) : todayHoliday ? (
                      <StatusBadge status="Holiday" />
                    ) : (
                      <span className="status-inline status-neutral">
                        <span className="status-inline-dot" aria-hidden="true" />
                        <span>Not clocked in</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div
          className="split-col-secondary"
          style={{ display: 'flex', flexDirection: 'column', gap: 32 }}
        >
          <section className="section-block">
            <div className="section-head">
              <h2 className="section-title">Pending time-edit requests</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('attendance', { attendanceTab: 'requests' })}
              >
                View all
              </button>
            </div>
            <div className="hairline-list">
              {pendingCorrections.length === 0 ? (
                <div style={{ padding: '24px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                  All time-edit requests reviewed
                </div>
              ) : (
                pendingCorrections.map((req) => {
                  const emp = staff.find((s) => s.id === req.staffId);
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
                  return (
                    <div
                      key={req.id}
                      className="hairline-row"
                      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                    >
                      <div>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {emp?.name ?? req.staffId}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ps-text-muted)' }}>
                            · {formatDate(req.date)}
                          </span>
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ fontSize: 12.5, color: 'var(--ps-text-muted)', marginTop: 4 }}
                        >
                          <span>{origSummary}</span>
                          <span style={{ margin: '0 6px' }}>→</span>
                          <span style={{ color: '#fff', fontWeight: 500 }}>{propSummary}</span>
                          {propMins > 0 && (
                            <span style={{ marginLeft: 6 }}>
                              ({formatMinutesDuration(propMins)})
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ps-text-muted)' }}>
                        {req.reason}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            reviewAttendanceCorrection(req.id, 'Approved', 'Approved')
                          }
                        >
                          <Check size={14} strokeWidth={1.5} />
                          Approve
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--ps-red)' }}
                          onClick={() =>
                            reviewAttendanceCorrection(req.id, 'Rejected', 'Declined')
                          }
                        >
                          <X size={14} strokeWidth={1.5} />
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="section-block">
            <div className="section-head">
              <h2 className="section-title">Pending leave requests</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  onNavigate('leave', {
                    leaveTab: 'requests',
                    leaveStatus: pendingLeaves.length > 0 ? 'Pending' : 'ALL',
                  })
                }
              >
                View all
              </button>
            </div>
            <div className="hairline-list">
              {pendingLeaves.length === 0 ? (
                <div style={{ padding: '24px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                  All requests reviewed
                </div>
              ) : (
                pendingLeaves.map((req) => {
                  const emp = staff.find((s) => s.id === req.staffId);
                  return (
                    <div
                      key={req.id}
                      className="hairline-row"
                      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                    >
                      <div>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {emp?.name ?? req.staffId}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ps-text-muted)' }}>
                            · {req.type}
                          </span>
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ fontSize: 12.5, color: 'var(--ps-text-muted)', marginTop: 4 }}
                        >
                          {formatDate(req.startDate)}
                          {req.endDate !== req.startDate ? ` – ${formatDate(req.endDate)}` : ''} ·{' '}
                          {req.days} day{req.days === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ps-text-muted)' }}>
                        {req.reason}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => reviewLeaveRequest(req.id, 'Approved', 'Approved')}
                        >
                          <Check size={14} strokeWidth={1.5} />
                          Approve
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--ps-red)' }}
                          onClick={() => reviewLeaveRequest(req.id, 'Rejected', 'Declined')}
                        >
                          <X size={14} strokeWidth={1.5} />
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
};
