import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Download,
  LogIn,
  LogOut as LogOutIcon,
  Users,
  Wallet,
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
    // STAFF VIEW OVERVIEW
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="page-title">
              Good {now.getHours() < 12 ? 'morning' : now.getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              {currentUser.name.split(' ')[0]}
            </h1>
            <p className="page-subtitle">
              {currentUser.designation} • {currentUser.department} • {currentUser.location}
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('leave')}
          >
            Apply for Leave
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Live Shift Clock-In Card */}
        <div
          className="panel"
          style={{
            padding: '22px 24px',
            background:
              'linear-gradient(135deg, #161616 0%, #111111 65%, rgba(188, 225, 58, 0.08) 100%)',
            borderColor: 'var(--ps-border-strong)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <div
              className="font-accent"
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--ps-accent)',
                letterSpacing: '0.08em',
              }}
            >
              DAILY ATTENDANCE • {formatDate(todayISO).toUpperCase()}
            </div>
            <div
              className="font-accent tabular-nums"
              style={{
                fontSize: 34,
                fontWeight: 700,
                color: '#ffffff',
                marginTop: 6,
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
                gap: 10,
                marginTop: 10,
                fontSize: 13,
                color: 'var(--ps-text-muted)',
              }}
            >
              {todayHoliday ? (
                <StatusBadge status="Holiday" />
              ) : myTodayRecord ? (
                <StatusBadge status={myTodayRecord.status} />
              ) : (
                <span className="badge badge-neutral">Not Clocked In</span>
              )}

              {myTodayRecord?.checkIn && (
                <span className="tabular-nums">
                  In: <strong style={{ color: '#fff' }}>{formatTime12(myTodayRecord.checkIn)}</strong>
                </span>
              )}
              {myTodayRecord?.checkOut && (
                <span className="tabular-nums">
                  Out: <strong style={{ color: '#fff' }}>{formatTime12(myTodayRecord.checkOut)}</strong> •{' '}
                  {calcDurationHours(myTodayRecord.checkIn, myTodayRecord.checkOut)}
                </span>
              )}
              {todayHoliday && <span>Holiday: {todayHoliday.name}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!myTodayRecord?.checkIn ? (
              <button
                className="btn btn-primary"
                onClick={() => clockIn(currentUser.id)}
              >
                <LogIn size={16} />
                Clock In Now
              </button>
            ) : !myTodayRecord?.checkOut ? (
              <button
                className="btn btn-primary"
                onClick={() => clockOut(currentUser.id)}
              >
                <LogOutIcon size={16} />
                Clock Out
              </button>
            ) : (
              <div
                className="badge badge-green"
                style={{ padding: '10px 14px', fontSize: 13 }}
              >
                <Check size={15} />
                Shift Completed Today
              </div>
            )}
          </div>
        </div>

        {/* Stat Strip */}
        <div className="grid-4">
          <div className="stat-card">
            <div className="stat-card-label">
              <span>{formatMonthLabel(currentMonth)} Attendance</span>
              <Clock size={15} color="var(--ps-accent)" />
            </div>
            <div className="stat-card-value tabular-nums">{myPresentCount} days</div>
            <div className="stat-card-sub">
              {myLateCount} late arrival{myLateCount === 1 ? '' : 's'} this month
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">
              <span>Casual Leave Balance</span>
              <CalendarDays size={15} color="var(--ps-green)" />
            </div>
            <div className="stat-card-value tabular-nums">
              {currentUser.leaveBalances.casual} days
            </div>
            <div className="stat-card-sub">Available for immediate use</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">
              <span>Sick &amp; Earned Leave</span>
              <CalendarDays size={15} color="var(--ps-blue)" />
            </div>
            <div className="stat-card-value tabular-nums">
              {currentUser.leaveBalances.sick} SL / {currentUser.leaveBalances.earned} EL
            </div>
            <div className="stat-card-sub">Combined {currentUser.leaveBalances.sick + currentUser.leaveBalances.earned} days remaining</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">
              <span>Latest Net Salary</span>
              <Wallet size={15} color="var(--ps-accent)" />
            </div>
            <div className="stat-card-value tabular-nums">
              {myLatestSlip ? formatINR(myLatestSlip.netPay) : '—'}
            </div>
            <div className="stat-card-sub">
              {myLatestSlip
                ? `${formatMonthLabel(myLatestSlip.month)} • ${myLatestSlip.paymentStatus}`
                : 'No payslip generated'}
            </div>
          </div>
        </div>

        {/* Two Columns: Recent Attendance & Latest Payslip + Holidays */}
        <div className="grid-2">
          <div className="panel" style={{ overflow: 'hidden' }}>
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--ps-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: '#fff' }}>
                Recent Attendance Logs
              </h2>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('attendance')}
              >
                Full Log
              </button>
            </div>
            <div className="table-wrap">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>In / Out</th>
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
                        <td className="tabular-nums">{formatDate(rec.date)}</td>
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {myLatestSlip && (
              <div className="panel" style={{ padding: '18px 20px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', fontWeight: 600 }}>
                      LATEST PAYSLIP
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 700, color: '#fff', marginTop: 2 }}>
                      {formatMonthLabel(myLatestSlip.month)}
                    </div>
                  </div>
                  <StatusBadge status={myLatestSlip.paymentStatus} />
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 10,
                    padding: '12px 0',
                    borderTop: '1px solid var(--ps-border)',
                    borderBottom: '1px solid var(--ps-border)',
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>Gross</div>
                    <div className="font-accent tabular-nums" style={{ fontWeight: 700, color: '#fff' }}>
                      {formatINR(myLatestSlip.grossEarnings)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>Deductions</div>
                    <div className="font-accent tabular-nums" style={{ fontWeight: 700, color: 'var(--ps-red)' }}>
                      -{formatINR(myLatestSlip.totalDeductions)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>Net Pay</div>
                    <div className="font-accent tabular-nums" style={{ fontWeight: 700, color: 'var(--ps-accent)' }}>
                      {formatINR(myLatestSlip.netPay)}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => downloadPayslipPDF(myLatestSlip, currentUser)}
                  >
                    <Download size={14} />
                    Download PDF
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedSlip(myLatestSlip)}
                  >
                    View / Print Slip
                  </button>
                </div>
              </div>
            )}

            <div className="panel" style={{ padding: '18px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#fff' }}>
                  Upcoming Holidays
                </h2>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => onNavigate('holidays')}
                >
                  Calendar
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {upcomingHolidays.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--ps-text-muted)' }}>
                    No upcoming holidays scheduled.
                  </div>
                ) : (
                  upcomingHolidays.map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 8,
                        backgroundColor: '#121212',
                        border: '1px solid var(--ps-border)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: '#fff' }}>
                          {h.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                          {formatDate(h.date)} • {h.location}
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

  // ADMIN COMMAND CENTER OVERVIEW
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Operations Command Center</h1>
          <p className="page-subtitle">
            Live snapshot for {formatDate(todayISO)} • {activeStaff.length} active Powershift staff
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('attendance')}
          >
            Manage Attendance
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate('payroll')}
          >
            Run Payroll
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Admin KPI Grid */}
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Active Team</span>
            <Users size={15} color="var(--ps-accent)" />
          </div>
          <div className="stat-card-value tabular-nums">{activeStaff.length}</div>
          <div className="stat-card-sub">
            {presentToday} clocked in today • {onLeaveToday} on leave
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">
            <span>Pending Leave Approvals</span>
            <CalendarDays size={15} color="var(--ps-amber)" />
          </div>
          <div className="stat-card-value tabular-nums">{pendingLeaves.length}</div>
          <div className="stat-card-sub">
            {pendingLeaves.length > 0 ? 'Requires admin review' : 'All requests cleared'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">
            <span>{formatMonthLabel(currentMonth)} Payroll</span>
            <Wallet size={15} color="var(--ps-accent)" />
          </div>
          <div className="stat-card-value tabular-nums">{formatINR(monthNetTotal)}</div>
          <div className="stat-card-sub">
            {monthPayroll.length} employee cycle entries
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">
            <span>Upcoming Holiday</span>
            <CalendarDays size={15} color="var(--ps-green)" />
          </div>
          <div className="stat-card-value" style={{ fontSize: 18 }}>
            {upcomingHolidays[0]?.name ?? 'None'}
          </div>
          <div className="stat-card-sub">
            {upcomingHolidays[0]
              ? `${formatDate(upcomingHolidays[0].date)} • ${upcomingHolidays[0].location}`
              : 'Add holidays in Holiday Calendar'}
          </div>
        </div>
      </div>

      {/* Today's Live Roster + Pending Approvals */}
      <div className="grid-2">
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--ps-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: '#fff' }}>
              Today&apos;s Team Attendance ({formatDate(todayISO)})
            </h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('attendance')}
            >
              Edit / Override
            </button>
          </div>
          <div className="table-wrap">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Clock In / Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeStaff.map((member) => {
                  const rec = todayRecordsMap.get(member.id);
                  return (
                    <tr key={member.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{member.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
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
                          <span className="badge badge-neutral">Not Clocked In</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Leave Approvals Queue */}
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--ps-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: '#fff' }}>
              Pending Leave Approvals
            </h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('leave')}
            >
              All Requests
            </button>
          </div>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pendingLeaves.length === 0 ? (
              <div
                style={{
                  padding: '28px 16px',
                  textAlign: 'center',
                  color: 'var(--ps-text-muted)',
                }}
              >
                No pending leave requests right now.
              </div>
            ) : (
              pendingLeaves.map((req) => {
                const emp = staff.find((s) => s.id === req.staffId);
                return (
                  <div
                    key={req.id}
                    style={{
                      backgroundColor: '#121212',
                      border: '1px solid var(--ps-border)',
                      borderRadius: 10,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#fff' }}>
                          {emp?.name ?? req.staffId}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ps-text-muted)' }}>
                            • {req.type}
                          </span>
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-accent)', marginTop: 2 }}>
                          {formatDate(req.startDate)}
                          {req.endDate !== req.startDate ? ` → ${formatDate(req.endDate)}` : ''} ({req.days} day{req.days === 1 ? '' : 's'})
                        </div>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
                      {req.reason}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => reviewLeaveRequest(req.id, 'Approved', 'Approved via Command Center')}
                      >
                        <Check size={14} />
                        Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => reviewLeaveRequest(req.id, 'Rejected', 'Declined by Admin')}
                      >
                        <X size={14} />
                        Reject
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
