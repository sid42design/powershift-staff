import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  LogIn,
  LogOut as LogOutIcon,
  X,
} from 'lucide-react';
import type { NavTab } from '../components/Layout';
import { PayslipModal } from '../components/PayslipModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { PayrollEntry } from '../types';
import {
  calcRecordDuration,
  formatDate,
  formatINR,
  formatMonthLabel,
  formatSessionsSummary,
  formatTime12,
  getRecordSessions,
  getTodayISO,
  isRecordActive,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';

interface OverviewViewProps {
  onNavigate: (tab: NavTab) => void;
}

function toDayMinutes(time24?: string): number {
  if (!time24) return 0;
  const [h, m] = time24.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

function formatDayMonth(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    staff,
    attendance,
    leaveRequests,
    holidays,
    payroll,
    clockIn,
    clockOut,
    reviewLeaveRequest,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [selectedSlip, setSelectedSlip] = useState<PayrollEntry | null>(null);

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

  const isAdmin = currentUser.role === 'admin';
  const myTodayRecord = attendance.find(
    (a) => a.staffId === currentUser.id && a.date === todayISO
  );
  const myTodaySessions = getRecordSessions(myTodayRecord);
  const myActiveNow = isRecordActive(myTodayRecord);
  const myTodayWorked = calcRecordDuration(myTodayRecord);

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

  // Admin computations
  const activeStaff = staff.filter((s) => s.status === 'Active');
  const todayRecordsMap = new Map(
    attendance.filter((a) => a.date === todayISO).map((a) => [a.staffId, a])
  );
  const pendingLeaves = leaveRequests.filter((r) => r.status === 'Pending');
  const monthPayroll = payroll.filter((p) => p.month === currentMonth);
  const monthNetTotal = monthPayroll.reduce((sum, p) => sum + p.netPay, 0);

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

  const liveClockStr = now
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
    .toUpperCase();

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (!isAdmin) {
    // STAFF OVERVIEW
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">My workspace</h1>
            <p className="page-subtitle">
              {currentUser.name} · {currentUser.designation} · {currentUser.location}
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
          {/* Shift Console Band (Supports multiple clock-ins & clock-outs per day) */}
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
                  <span>
                    {myActiveNow
                      ? 'Active shift session'
                      : myTodaySessions.length > 0
                      ? `Clocked out · ${myTodaySessions.length} session${
                          myTodaySessions.length === 1 ? '' : 's'
                        } today`
                      : `Today · ${formatDate(todayISO)}`}
                  </span>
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
                  {liveClockStr}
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

                  {myTodayWorked !== '—' && (
                    <span className="tabular-nums">
                      Total logged{' '}
                      <span style={{ color: '#ffffff', fontWeight: 500 }}>
                        {myTodayWorked}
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
                    {myTodaySessions.length > 0 ? 'Clock in again' : 'Clock in'}
                  </button>
                )}
              </div>
            </div>

            {myTodaySessions.length > 0 && (
              <>
                <div className="session-list">
                  {myTodaySessions.map((sess, idx) => {
                    const isOpen = !sess.checkOut;
                    return (
                      <span
                        key={`${sess.checkIn}-${idx}`}
                        className={`session-pill tabular-nums ${isOpen ? 'active' : ''}`}
                      >
                        <span style={{ color: isOpen ? 'var(--ps-accent)' : 'var(--ps-text-muted)' }}>
                          #{idx + 1}
                        </span>
                        <span>
                          {formatTime12(sess.checkIn)} –{' '}
                          {sess.checkOut ? formatTime12(sess.checkOut) : 'Active'}
                        </span>
                      </span>
                    );
                  })}
                </div>

                {/* Proportional 24h Intraday Shift Timeline */}
                <div className="shift-timeline-wrap" aria-label="Intraday session timeline">
                  <div className="shift-timeline-track">
                    {myTodaySessions.map((sess, idx) => {
                      const startMin = toDayMinutes(sess.checkIn);
                      const endMin = sess.checkOut
                        ? Math.max(startMin, toDayMinutes(sess.checkOut))
                        : Math.max(startMin, nowMinutes);
                      const leftPct = (startMin / 1440) * 100;
                      const widthPct = Math.max(1.2, ((endMin - startMin) / 1440) * 100);
                      return (
                        <div
                          key={`seg-${sess.checkIn}-${idx}`}
                          className={`shift-timeline-seg ${!sess.checkOut ? 'open' : ''}`}
                          style={{
                            left: `${leftPct.toFixed(2)}%`,
                            width: `${Math.min(100 - leftPct, widthPct).toFixed(2)}%`,
                          }}
                          title={`Session #${idx + 1}: ${formatTime12(sess.checkIn)} – ${
                            sess.checkOut ? formatTime12(sess.checkOut) : 'Active'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="shift-timeline-ticks tabular-nums">
                    <span>12 AM</span>
                    <span>06 AM</span>
                    <span>12 PM</span>
                    <span>06 PM</span>
                    <span>12 AM</span>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Distinct KPI Summary Band */}
          <section className="section-band" aria-label="Monthly summary">
            <div className="metric-strip">
              <div className="metric-cell">
                <div className="metric-label">{formatMonthLabel(currentMonth)}</div>
                <div className="metric-value tabular-nums">{myPresentCount} days</div>
                <div className="metric-sub">
                  {myLateCount} late arrival{myLateCount === 1 ? '' : 's'}
                </div>
              </div>

              <div className="metric-cell">
                <div className="metric-label">Casual leave</div>
                <div className="metric-value tabular-nums">
                  {currentUser.leaveBalances.casual} days
                </div>
                <div className="metric-sub">Available balance</div>
              </div>

              <div className="metric-cell">
                <div className="metric-label">Sick &amp; earned</div>
                <div className="metric-value tabular-nums">
                  {currentUser.leaveBalances.sick + currentUser.leaveBalances.earned} days
                </div>
                <div className="metric-sub tabular-nums">
                  {currentUser.leaveBalances.sick} SL · {currentUser.leaveBalances.earned} EL remaining
                </div>
              </div>

              <div className="metric-cell">
                <div className="metric-label">Latest net pay</div>
                <div className="metric-value tabular-nums">
                  {myLatestSlip ? formatINR(myLatestSlip.netPay) : '—'}
                </div>
                <div className="metric-sub">
                  {myLatestSlip
                    ? `${formatMonthLabel(myLatestSlip.month)} · ${myLatestSlip.paymentStatus}`
                    : 'No payslip issued'}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Distinct Content Sections Split */}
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
                    <th>Sessions</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myMonthAttendance
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 6)
                    .map((rec) => {
                      const sess = getRecordSessions(rec);
                      return (
                        <tr key={rec.id}>
                          <td
                            className="tabular-nums"
                            style={{ color: '#fff', fontWeight: 500, whiteSpace: 'nowrap' }}
                          >
                            {formatDate(rec.date)}
                          </td>
                          <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                            {sess.length > 0 ? formatSessionsSummary(rec) : rec.notes || '—'}
                          </td>
                          <td
                            className="tabular-nums"
                            style={{ color: '#fff', whiteSpace: 'nowrap' }}
                          >
                            {calcRecordDuration(rec)}
                          </td>
                          <td>
                            <StatusBadge status={rec.status} />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked rows */}
            <div className="mobile-row-list">
              {myMonthAttendance
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 5)
                .map((rec) => {
                  const sess = getRecordSessions(rec);
                  return (
                    <div key={rec.id} className="mobile-row-item">
                      <div className="mobile-row-top">
                        <span className="tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                          {formatDate(rec.date)}
                        </span>
                        <StatusBadge status={rec.status} />
                      </div>
                      <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                        {sess.length > 0 ? formatSessionsSummary(rec) : rec.notes || 'No punches'}
                      </div>
                      {calcRecordDuration(rec) !== '—' && (
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-accent)' }}>
                          Total {calcRecordDuration(rec)} ({sess.length} session
                          {sess.length === 1 ? '' : 's'})
                        </div>
                      )}
                    </div>
                  );
                })}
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
                  <StatusBadge status={myLatestSlip.paymentStatus} />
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
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 500, color: '#fff', marginTop: 4 }}>
                      {formatINR(myLatestSlip.grossEarnings)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Deductions</div>
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 500, color: 'var(--ps-red)', marginTop: 4 }}>
                      −{formatINR(myLatestSlip.totalDeductions)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Net pay</div>
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 500, color: 'var(--ps-accent)', marginTop: 4 }}>
                      {formatINR(myLatestSlip.netPay)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, paddingTop: 16, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadPayslipPDF(myLatestSlip, currentUser)}
                  >
                    <Download size={14} strokeWidth={1.5} />
                    Download PDF
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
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
                  All holidays
                </button>
              </div>
              <div className="hairline-list">
                {upcomingHolidays.length === 0 ? (
                  <div style={{ padding: '20px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                    No upcoming holidays scheduled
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
      </>
    );
  }

  // ADMIN OVERVIEW
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team overview</h1>
          <p className="page-subtitle">
            {formatDate(todayISO)} · {activeStaff.length} active staff across Bengaluru HQ and remote
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('attendance')}
          >
            Review attendance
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

      {/* Distinct Admin KPI Band */}
      <section className="section-band" aria-label="Operations summary">
        <div className="metric-strip">
          <div className="metric-cell">
            <div className="metric-label">Active team</div>
            <div className="metric-value tabular-nums">{activeStaff.length}</div>
            <div className="metric-sub">
              {presentToday} clocked in · {statusBreakdown.onLeave} on leave
            </div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Pending leave</div>
            <div className="metric-value tabular-nums">{pendingLeaves.length}</div>
            <div className="metric-sub">
              {pendingLeaves.length > 0 ? 'Awaiting approval' : 'All reviewed'}
            </div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">{formatMonthLabel(currentMonth)}</div>
            <div className="metric-value tabular-nums">{formatINR(monthNetTotal)}</div>
            <div className="metric-sub">
              {monthPayroll.length} employee slips
            </div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Next holiday</div>
            <div className="metric-value tabular-nums">
              {upcomingHolidays[0] ? formatDayMonth(upcomingHolidays[0].date) : '—'}
            </div>
            <div className="metric-sub">
              {upcomingHolidays[0]
                ? `${upcomingHolidays[0].name} · ${upcomingHolidays[0].location}`
                : 'Add dates in Holidays'}
            </div>
          </div>
        </div>
      </section>

      {/* Distinct Two-Column Operations Split */}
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
              Manage logs
            </button>
          </div>

          {/* Proportional Team Attendance Ratio Moment */}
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
                  <th>Sessions</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((member) => {
                  const rec = todayRecordsMap.get(member.id);
                  const sess = getRecordSessions(rec);
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ fontWeight: 500, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {member.department}
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                        {sess.length > 0 ? formatSessionsSummary(rec) : '—'}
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
              const sess = getRecordSessions(rec);
              return (
                <div key={member.id} className="mobile-row-item">
                  <div className="mobile-row-top">
                    <div>
                      <div style={{ fontWeight: 500, color: '#fff' }}>{member.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {member.department}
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
                  {sess.length > 0 && (
                    <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                      {formatSessionsSummary(rec)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="section-block split-col-secondary">
          <div className="section-head">
            <h2 className="section-title">Pending leave requests</h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('leave')}
            >
              View all
            </button>
          </div>
          <div className="hairline-list">
            {pendingLeaves.length === 0 ? (
              <div style={{ padding: '24px 0', fontSize: 13, color: 'var(--ps-text-muted)' }}>
                All leave requests have been reviewed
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
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                      }}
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
                          style={{ fontSize: 12.5, color: 'var(--ps-accent)', marginTop: 4 }}
                        >
                          {formatDate(req.startDate)}
                          {req.endDate !== req.startDate ? ` – ${formatDate(req.endDate)}` : ''} ·{' '}
                          {req.days} day{req.days === 1 ? '' : 's'}
                        </div>
                      </div>
                      <StatusBadge status={req.status} />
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
    </>
  );
};
