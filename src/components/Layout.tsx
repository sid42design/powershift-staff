import React, { useState } from 'react';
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
  const { currentUser, logout, leaveRequests, resetDemoData } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const pendingLeavesCount = leaveRequests.filter((r) => r.status === 'Pending').length;

  const navItems: Array<{
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
    adminOnly?: boolean;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      shortLabel: 'Home',
      icon: <LayoutDashboard size={16} strokeWidth={1.5} />,
    },
    {
      id: 'attendance',
      label: 'Attendance',
      shortLabel: 'Shifts',
      icon: <CalendarCheck2 size={16} strokeWidth={1.5} />,
    },
    {
      id: 'leave',
      label: 'Leave',
      shortLabel: 'Leave',
      icon: <CalendarOff size={16} strokeWidth={1.5} />,
      badge: isAdmin && pendingLeavesCount > 0 ? pendingLeavesCount : undefined,
    },
    {
      id: 'holidays',
      label: 'Holidays',
      shortLabel: 'Holidays',
      icon: <CalendarDays size={16} strokeWidth={1.5} />,
    },
    {
      id: 'staff',
      label: 'Team & pay',
      shortLabel: 'Team',
      icon: <Users size={16} strokeWidth={1.5} />,
      adminOnly: true,
    },
    {
      id: 'payroll',
      label: isAdmin ? 'Payroll' : 'Payslips',
      shortLabel: isAdmin ? 'Payroll' : 'Payslips',
      icon: <Wallet size={16} strokeWidth={1.5} />,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);

  const handleNavClick = (id: NavTab) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      <header className="top-header no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <button
            className="btn-icon mobile-menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? (
              <X size={18} strokeWidth={1.5} />
            ) : (
              <Menu size={18} strokeWidth={1.5} />
            )}
          </button>
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('overview');
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}
          >
            <PowershiftLogo height={20} variant="dark-ui" accentMark={true} />
            <span
              className="header-portal-role"
              style={{
                color: isAdmin ? 'var(--ps-accent)' : 'var(--ps-text-muted)',
                fontSize: 12,
                fontWeight: 500,
                paddingLeft: 12,
                borderLeft: '1px solid var(--ps-hairline)',
              }}
            >
              {isAdmin ? 'Admin' : 'Staff'}
            </span>
          </a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              className="font-accent"
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                backgroundColor: isAdmin ? 'var(--ps-accent-tint)' : 'var(--ps-bg-elevated)',
                border: `1px solid ${isAdmin ? 'var(--ps-accent-border)' : 'var(--ps-hairline)'}`,
                color: isAdmin ? 'var(--ps-accent)' : '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 500,
                fontSize: 12,
              }}
            >
              {getInitials(currentUser.name)}
            </div>
            <div className="header-user-meta" style={{ lineHeight: 1.3 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: '#ffffff' }}>
                {currentUser.name}
              </div>
              <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                {currentUser.id} · {currentUser.department}
              </div>
            </div>
          </div>

          <button
            className="btn btn-ghost btn-sm"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} strokeWidth={1.5} />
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
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--ps-text-dim)',
                padding: '8px 12px',
              }}
            >
              Workspace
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
                        className="tabular-nums"
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: 'var(--ps-accent)',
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
              borderTop: '1px solid var(--ps-hairline)',
              paddingTop: 16,
              paddingLeft: 8,
              paddingRight: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>
                {currentUser.designation}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                {currentUser.location}
              </div>
            </div>

            <button
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', justifyContent: 'flex-start', paddingLeft: 8 }}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={16} strokeWidth={1.5} />
              Restore sample data
            </button>
          </div>
        </aside>

        <main className="main-content">{children}</main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav no-print" aria-label="Mobile navigation">
        {visibleNav.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
              {item.badge !== undefined && (
                <span className="mobile-nav-badge tabular-nums">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <ConfirmModal
        open={confirmReset}
        title="Restore sample data"
        description="Reset all staff profiles, attendance logs, leave requests, holidays, and payroll records back to the initial Powershift dataset."
        confirmLabel="Restore sample data"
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
