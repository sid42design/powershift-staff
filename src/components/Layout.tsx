import React, { useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CalendarOff,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Role } from '../types';
import { getInitials } from '../utils/format';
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
  const {
    currentUser,
    canAccessAdmin,
    isAdminView,
    setViewMode,
    logout,
    changeOwnPassword,
    leaveRequests,
    attendanceCorrections,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwError, setPwError] = useState('');

  if (!currentUser) return null;

  const openPasswordModal = () => {
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setShowNewPw(false);
    setPwError('');
    setPwModalOpen(true);
    setSidebarOpen(false);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw !== confirmPw) {
      setPwError('New passwords do not match');
      return;
    }
    const res = changeOwnPassword(currentPw, newPw);
    if (!res.ok) {
      setPwError(res.error ?? 'Unable to update password');
      return;
    }
    setPwModalOpen(false);
  };

  const isAdmin = isAdminView;
  const pendingLeavesCount = leaveRequests.filter((r) => r.status === 'Pending').length;
  const pendingCorrectionsCount = attendanceCorrections.filter(
    (r) => r.status === 'Pending'
  ).length;

  const handleModeSwitch = (mode: Role) => {
    setViewMode(mode);
    if (mode === 'staff' && activeTab === 'staff') {
      onTabChange('overview');
    }
  };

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
      badge: isAdmin && pendingCorrectionsCount > 0 ? pendingCorrectionsCount : undefined,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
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
            <PowershiftLogo height={28} variant="dark-ui" className="header-brand-logo" />
            {!canAccessAdmin && (
              <span
                className="header-portal-role"
                style={{
                  color: 'var(--ps-text-muted)',
                  fontSize: 12,
                  fontWeight: 500,
                  paddingLeft: 12,
                  borderLeft: '1px solid var(--ps-hairline)',
                }}
              >
                Staff
              </span>
            )}
          </a>

          {canAccessAdmin && (
            <div
              className="role-view-switch"
              role="group"
              aria-label="Switch workspace view"
              style={{ marginLeft: 4 }}
            >
              <button
                type="button"
                className={`role-switch-btn ${!isAdmin ? 'active' : ''}`}
                onClick={() => handleModeSwitch('staff')}
                aria-pressed={!isAdmin}
              >
                <span className="role-switch-icon" aria-hidden="true">
                  <User size={13} strokeWidth={1.5} />
                </span>
                <span>Employee</span>
              </button>
              <button
                type="button"
                className={`role-switch-btn ${isAdmin ? 'active admin-mode' : ''}`}
                onClick={() => handleModeSwitch('admin')}
                aria-pressed={isAdmin}
              >
                <span className="role-switch-icon" aria-hidden="true">
                  <ShieldCheck size={13} strokeWidth={1.5} />
                </span>
                <span>Admin</span>
                {!isAdmin && pendingLeavesCount + pendingCorrectionsCount > 0 && (
                  <span
                    className="role-switch-dot"
                    title={`${pendingLeavesCount + pendingCorrectionsCount} pending request${
                      pendingLeavesCount + pendingCorrectionsCount === 1 ? '' : 's'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              className="font-accent"
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                backgroundColor: 'var(--ps-bg-elevated)',
                border: '1px solid var(--ps-border)',
                color: '#ffffff',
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
          <nav className="sidebar-nav" aria-label="Main navigation">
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
                        color: isActive ? '#ffffff' : 'var(--ps-text-muted)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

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
              <div style={{ fontSize: 12.5, fontWeight: 500, color: '#ffffff' }}>
                {currentUser.designation}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                {currentUser.location}
              </div>
            </div>

            <button
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', justifyContent: 'flex-start', paddingLeft: 8 }}
              onClick={openPasswordModal}
            >
              <KeyRound size={16} strokeWidth={1.5} />
              Change password
            </button>
          </div>
        </aside>

        <main className="main-content">
          {currentUser.mustChangePassword && (
            <div
              role="status"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 10,
                backgroundColor: 'var(--ps-bg-surface)',
                border: '1px solid rgba(188, 225, 58, 0.35)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <KeyRound
                  size={16}
                  strokeWidth={1.5}
                  style={{ color: 'var(--ps-accent)', flexShrink: 0 }}
                />
                <span style={{ fontSize: 13, color: '#ffffff' }}>
                  You are signed in with a temporary password. Update it to secure your account.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openPasswordModal}
              >
                Set new password
              </button>
            </div>
          )}
          {children}
        </main>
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

      {pwModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Change password</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setPwModalOpen(false)}
                aria-label="Close"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            <form onSubmit={handlePasswordSubmit}>
              <div className="modal-body" style={{ gap: 16 }}>
                <div style={{ fontSize: 13, color: 'var(--ps-text-muted)' }}>
                  Signed in as <span style={{ color: '#ffffff', fontWeight: 500 }}>{currentUser.email}</span>
                </div>

                {pwError && (
                  <div
                    role="alert"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      backgroundColor: 'var(--ps-red-tint)',
                      color: '#ffd0d0',
                      fontSize: 13,
                    }}
                  >
                    {pwError}
                  </div>
                )}

                <div className="field-group">
                  <label className="field-label" htmlFor="pw-current">
                    Current password
                  </label>
                  <input
                    id="pw-current"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    required
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="pw-new">
                    New password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="pw-new"
                      className="input"
                      type={showNewPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      style={{ paddingRight: 40 }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--ps-text-muted)',
                        cursor: 'pointer',
                        padding: 4,
                        display: 'flex',
                      }}
                    >
                      {showNewPw ? (
                        <EyeOff size={16} strokeWidth={1.5} />
                      ) : (
                        <Eye size={16} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="pw-confirm">
                    Confirm new password
                  </label>
                  <input
                    id="pw-confirm"
                    className="input"
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPwModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Update password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
