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
  calcDurationHours,
  formatDate,
  formatINR,
  formatMonthLabel,
  formatTime12,
  getTodayISO,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';

interface OverviewViewProps {
  onNavigate: (tab: NavTab) => void;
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

  const presentToday = activeStaff.filter((s) => {
    const st = todayRecordsMap.get(s.id)?.status;
    return st === 'Present' || st === 'Late' || st === 'Half Day';
  }).length;
  const onLeaveToday = activeStaff.filter(
    (s) => todayRecordsMap.get(s.id)?.status === 'On Leave'
  ).length;

  const liveClockStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  if (!isAdmin) {
    // STAFF OVERVIEW
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div className="page-header">
          <div>
            <h1 className="page-title">My workspace</h1>
            <p className="page-subtitle">
              {currentUser.name} · {currentUser.designation} · {currentUser.location}
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('leave')}
          >
            Request leave
            <ArrowRight size={14} strokeWidth={1.6} />
          </button>
        </div>

        {/* Open Live Shift Bar (no boxed card) */}
        <div
          style={{
            padding: '8px 0 24px',
            borderBottom: '1px solid var(--ps-hairline)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ps-accent)' }}>
              Today · {formatDate(todayISO)}
            </div>
            <div
              className="font-accent tabular-nums"
              style={{
                fontSize: 38,
                fontWeight: 600,
                color: '#ffffff',
                marginTop: 4,
                lineHeight: 1.08,
                letterSpacing: '-0.02em',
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
                <span className="badge badge-neutral">Not clocked in</span>
              )}

              {myTodayRecord?.checkIn && (
                <span className="tabular-nums">
                  In <strong style={{ color: '#fff' }}>{formatTime12(myTodayRecord.checkIn)}</strong>
                </span>
              )}
              {myTodayRecord?.checkOut && (
                <span className="tabular-nums">
                  Out <strong style={{ color: '#fff' }}>{formatTime12(myTodayRecord.checkOut)}</strong> ·{' '}
                  {calcDurationHours(myTodayRecord.checkIn, myTodayRecord.checkOut)}
                </span>
              )}
              {todayHoliday && <span>{todayHoliday.name}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!myTodayRecord?.checkIn ? (
              <button
                className="btn btn-primary"
                onClick={() => clockIn(currentUser.id)}
              >
                <LogIn size={16} strokeWidth={1.6} />
                Clock in
              </button>
            ) : !myTodayRecord?.checkOut ? (
              <button
                className="btn btn-primary"
                onClick={() => clockOut(currentUser.id)}
              >
                <LogOutIcon size={16} strokeWidth={1.6} />
                Clock out
              </button>
            ) : (
              <span
                className="badge badge-green"
                style={{ padding: '9px 14px', fontSize: 13 }}
              >
                <Check size={15} strokeWidth={1.8} />
                Shift completed
              </span>
            )}
          </div>
        </div>

        {/* Hairline Metric Strip */}
        <div className="metric-strip" style={{ borderTop: 'none', marginTop: -28 }}>
          <div className="metric-cell">
            <div className="metric-label">{formatMonthLabel(currentMonth)} days</div>
            <div className="metric-value tabular-nums">{myPresentCount} days</div>
            <div className="metric-sub">
              {myLateCount} late arrival{myLateCount === 1 ? '' : 's'} this month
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
            <div className="metric-label">Sick &amp; earned leave</div>
            <div className="metric-value tabular-nums">
              {currentUser.leaveBalances.sick} SL · {currentUser.leaveBalances.earned} EL
            </div>
            <div className="metric-sub">
              {currentUser.leaveBalances.sick + currentUser.leaveBalances.earned} days remaining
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

        {/* Open Two-Column Split */}
        <div className="grid-2">
          <div>
            <div className="section-head">
              <h2 className="section-title">Recent attendance</h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('attendance')}
              >
                View all
              </button>
            </div>
            <div className="table-wrap">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Hours logged</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myMonthAttendance
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 6)
                    .map((rec) => (
                      <tr key={rec.id}>
                        <td className="tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                          {formatDate(rec.date)}
                        </td>
                        <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)' }}>
                          {rec.checkIn
                            ? `${formatTime12(rec.checkIn)} – ${formatTime12(rec.checkOut)}`
                            : rec.notes || '—'}
                        </td>
                        <td>
                          <StatusBadge status={rec.status} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {myLatestSlip && (
              <div>
                <div className="section-head">
                  <div>
                    <h2 className="section-title">
                      Latest payslip · {formatMonthLabel(myLatestSlip.month)}
                    </h2>
                  </div>
                  <StatusBadge status={myLatestSlip.paymentStatus} />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 12,
                    padding: '16px 0',
                    borderBottom: '1px solid var(--ps-hairline)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Gross</div>
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginTop: 2 }}>
                      {formatINR(myLatestSlip.grossEarnings)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Deductions</div>
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 600, color: 'var(--ps-red)', marginTop: 2 }}>
                      −{formatINR(myLatestSlip.totalDeductions)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>Net pay</div>
                    <div className="font-accent tabular-nums" style={{ fontSize: 16, fontWeight: 600, color: 'var(--ps-accent)', marginTop: 2 }}>
                      {formatINR(myLatestSlip.netPay)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, paddingTop: 14, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadPayslipPDF(myLatestSlip, currentUser)}
                  >
                    <Download size={14} strokeWidth={1.6} />
                    Download PDF
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedSlip(myLatestSlip)}
                  >
                    View payslip
                  </button>
                </div>
              </div>
            )}

            <div>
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
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: '#fff' }}>
                          {h.name}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 2 }}>
                          {formatDate(h.date)} · {h.location}
                        </div>
                      </div>
                      <StatusBadge status={h.type} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <PayslipModal
          entry={selectedSlip}
          staff={currentUser}
          onClose={() => setSelectedSlip(null)}
        />
      </div>
    );
  }

  // ADMIN OVERVIEW
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team overview</h1>
          <p className="page-subtitle">
            {formatDate(todayISO)} · {activeStaff.length} active staff across Bengaluru HQ and remote
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
            <ArrowRight size={14} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Hairline KPI Strip */}
      <div className="metric-strip" style={{ borderTop: 'none', marginTop: -28 }}>
        <div className="metric-cell">
          <div className="metric-label">Active team</div>
          <div className="metric-value tabular-nums">{activeStaff.length}</div>
          <div className="metric-sub">
            {presentToday} clocked in · {onLeaveToday} on leave
          </div>
        </div>

        <div className="metric-cell">
          <div className="metric-label">Pending leave</div>
          <div className="metric-value tabular-nums">{pendingLeaves.length}</div>
          <div className="metric-sub">
            {pendingLeaves.length > 0 ? 'Awaiting approval' : 'No pending requests'}
          </div>
        </div>

        <div className="metric-cell">
          <div className="metric-label">{formatMonthLabel(currentMonth)} payroll</div>
          <div className="metric-value tabular-nums">{formatINR(monthNetTotal)}</div>
          <div className="metric-sub">
            {monthPayroll.length} employee slips
          </div>
        </div>

        <div className="metric-cell">
          <div className="metric-label">Next holiday</div>
          <div className="metric-value" style={{ fontSize: 18 }}>
            {upcomingHolidays[0]?.name ?? 'None'}
          </div>
          <div className="metric-sub">
            {upcomingHolidays[0]
              ? `${formatDate(upcomingHolidays[0].date)} · ${upcomingHolidays[0].location}`
              : 'Add dates in Holidays'}
          </div>
        </div>
      </div>

      {/* Open Two-Column Split */}
      <div className="grid-2">
        <div>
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
          <div className="table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Clock in / out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((member) => {
                  const rec = todayRecordsMap.get(member.id);
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {member.department}
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ color: 'var(--ps-text-muted)' }}>
                        {rec?.checkIn
                          ? `${formatTime12(rec.checkIn)}${
                              rec.checkOut ? ` – ${formatTime12(rec.checkOut)}` : ' (Active)'
                            }`
                          : '—'}
                      </td>
                      <td>
                        {rec ? (
                          <StatusBadge status={rec.status} />
                        ) : todayHoliday ? (
                          <StatusBadge status="Holiday" />
                        ) : (
                          <span className="badge badge-neutral">Not clocked in</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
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
                    style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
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
                        <div style={{ fontWeight: 600, color: '#fff' }}>
                          {emp?.name ?? req.staffId}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ps-text-muted)' }}>
                            · {req.type}
                          </span>
                        </div>
                        <div
                          className="tabular-nums"
                          style={{ fontSize: 12.5, color: 'var(--ps-accent)', marginTop: 2 }}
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
                        className="btn btn-primary btn-sm"
                        onClick={() => reviewLeaveRequest(req.id, 'Approved', 'Approved')}
                      >
                        <Check size={14} strokeWidth={1.7} />
                        Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => reviewLeaveRequest(req.id, 'Rejected', 'Declined')}
                      >
                        <X size={14} strokeWidth={1.7} />
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
