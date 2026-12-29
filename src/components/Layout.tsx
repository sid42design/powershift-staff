import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CalendarOff,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getInitials } from '../utils/format';
import { ConfirmModal } from './ConfirmModal';
import { PowershiftLogo } from './PowershiftLogo';

export type NavTab =
  | 'overview'
  | 'attendance'
  | 'leave'
  | 'holidays'
  | 'staff'
  | 'payroll';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  children,
}) => {
  const { currentUser, logout, leaveRequests, holidays, resetDemoData } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const pendingLeavesCount = leaveRequests.filter((r) => r.status === 'Pending').length;
  const upcomingHoliday = holidays
    .filter((h) => h.date >= '2026-12-29')
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    adminOnly?: boolean;
  }> = [
    {
      id: 'overview',
      label: isAdmin ? 'Command Center' : 'My Workspace',
      icon: <LayoutDashboard size={17} />,
    },
    {
      id: 'attendance',
      label: isAdmin ? 'Attendance Logs' : 'My Attendance',
      icon: <CalendarCheck2 size={17} />,
    },
    {
      id: 'leave',
      label: isAdmin ? 'Leave Requests' : 'Leave & Balances',
      icon: <CalendarOff size={17} />,
      badge: isAdmin && pendingLeavesCount > 0 ? pendingLeavesCount : undefined,
    },
    {
      id: 'holidays',
      label: 'Holiday Calendar',
      icon: <CalendarDays size={17} />,
    },
    {
      id: 'staff',
      label: 'Team & Salaries',
      icon: <Users size={17} />,
      adminOnly: true,
    },
    {
      id: 'payroll',
      label: isAdmin ? 'Payroll & Payslips' : 'My Payslips',
      icon: <Wallet size={17} />,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);

  const dateLabel = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const handleNavClick = (id: NavTab) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Top Lime Marquee Strip matching powershift.in */}
      <div className="top-ticker no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span>POWERSHIFT OPS</span>
          <span style={{ opacity: 0.45 }}>|</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {upcomingHoliday
              ? `Next Holiday: ${upcomingHoliday.name} (${upcomingHoliday.date})`
              : 'Made for motor community'}
          </span>
        </div>
        <span className="tabular-nums ticker-time" style={{ flexShrink: 0 }}>
          {dateLabel} • {timeLabel}
        </span>
      </div>

      {/* Sticky Black Header */}
      <header className="top-header no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            className="btn-icon mobile-menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('overview');
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}
          >
            <PowershiftLogo height={20} variant="dark-ui" accentMark={true} />
            <span
              className="badge header-portal-badge"
              style={{
                backgroundColor: isAdmin ? 'var(--ps-accent)' : '#1c1c1c',
                color: isAdmin ? '#000000' : 'var(--ps-text)',
                borderColor: isAdmin ? 'transparent' : 'var(--ps-border-strong)',
              }}
            >
              {isAdmin ? 'ADMIN PORTAL' : 'STAFF PORTAL'}
            </span>
          </a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '4px 8px 4px 5px',
              borderRadius: 8,
              border: '1px solid var(--ps-border)',
              backgroundColor: '#0e0e0e',
            }}
          >
            <div
              className="font-accent"
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                backgroundColor: isAdmin ? 'var(--ps-accent)' : '#252525',
                color: isAdmin ? '#000000' : '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              {getInitials(currentUser.name)}
            </div>
            <div className="header-user-meta" style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                {currentUser.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}>
                {currentUser.id} • {currentUser.department}
              </div>
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={14} />
            <span className="header-signout-label">Sign out</span>
          </button>
        </div>
      </header>

      <div className="app-body">
        {sidebarOpen && (
          <div
            className="sidebar-overlay no-print"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={`sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
          <div>
            <div
              className="font-accent"
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.09em',
                color: 'var(--ps-text-dim)',
                padding: '0 10px 10px',
              }}
            >
              NAVIGATION
            </div>
            <nav className="sidebar-nav">
              {visibleNav.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavClick(item.id)}
                  >
                    <span className="nav-item-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className="badge tabular-nums"
                        style={{
                          backgroundColor: isActive ? '#000000' : 'var(--ps-accent)',
                          color: isActive ? 'var(--ps-accent)' : '#000000',
                          padding: '2px 7px',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--ps-border)',
              paddingTop: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                backgroundColor: '#121212',
                border: '1px solid var(--ps-border)',
                borderRadius: 10,
                padding: '12px',
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#ffffff' }}>
                {currentUser.designation}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ps-text-muted)', marginTop: 3 }}>
                {currentUser.location}
              </div>
            </div>

            <button
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={14} />
              Reset Sample Data
            </button>
          </div>
        </aside>

        <main className="main-content">{children}</main>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Reset Sample Data?"
        description="This will restore all demo staff profiles, attendance logs, leave requests, holidays, and payroll records back to the initial Powershift dataset."
        confirmLabel="Restore Defaults"
        danger={true}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
