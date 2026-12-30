import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Role } from '../types';
import { PowershiftLogo } from './PowershiftLogo';

export const LoginView: React.FC = () => {
  const { login, staff } = useApp();
  const [portalRole, setPortalRole] = useState<Role>('staff');
  const [identifier, setIdentifier] = useState('rohan@powershift.in');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestedRole, setSuggestedRole] = useState<Role | null>(null);

  const handlePortalSwitch = (role: Role) => {
    setPortalRole(role);
    setError(null);
    setSuggestedRole(null);
    if (role === 'admin') {
      setIdentifier('admin@powershift.in');
      setPassword('password123');
    } else {
      setIdentifier('rohan@powershift.in');
      setPassword('password123');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuggestedRole(null);
    const res = login(identifier, password, portalRole);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in. Check your credentials and try again.');
      if (res.suggestedRole) {
        setSuggestedRole(res.suggestedRole);
      }
    }
  };

  const handleSwitchAndRetry = () => {
    if (!suggestedRole) return;
    setPortalRole(suggestedRole);
    setError(null);
    setSuggestedRole(null);
    const res = login(identifier, password, suggestedRole);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
    }
  };

  const demoStaffList = staff.filter((s) => s.status === 'Active').slice(0, 4);

  return (
    <div className="login-shell">
      {/* Left Brand & Demo Accounts Pane (sits below sign-in form on mobile) */}
      <div className="login-brand-pane">
        <div>
          <div className="desktop-only-logo">
            <PowershiftLogo height={26} variant="dark-ui" accentMark={true} />
          </div>
          <h1
            className="font-accent"
            style={{
              margin: '28px 0 0',
              fontSize: 32,
              fontWeight: 600,
              lineHeight: 1.14,
              letterSpacing: '-0.03em',
              color: '#ffffff',
              maxWidth: 420,
            }}
          >
            Team attendance, leave, and payroll in one place
          </h1>
          <p
            style={{
              marginTop: 12,
              fontSize: 14,
              color: 'var(--ps-text-muted)',
              lineHeight: 1.6,
              maxWidth: 420,
            }}
          >
            Clock in and out across multiple shift sessions each day, apply for
            leave, view company holidays, and download monthly payslips.
          </p>
        </div>

        {/* Hairline-divided demo accounts */}
        <div style={{ maxWidth: 460 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--ps-accent)',
              paddingBottom: 10,
              borderBottom: '1px solid var(--ps-hairline)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <span>Quick demo accounts</span>
            <span style={{ color: 'var(--ps-text-dim)', fontWeight: 500 }}>
              Password: password123
            </span>
          </div>

          <div className="hairline-list">
            {demoStaffList.map((member) => {
              const isSelected =
                identifier.toLowerCase() === member.email.toLowerCase();
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setPortalRole(member.role);
                    setIdentifier(member.email);
                    setPassword(member.password);
                    setError(null);
                    setSuggestedRole(null);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 10px',
                    border: 'none',
                    borderBottom: '1px solid var(--ps-hairline)',
                    backgroundColor: isSelected
                      ? 'rgba(188, 225, 58, 0.08)'
                      : 'transparent',
                    color: 'var(--ps-text)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background-color 140ms ease',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        color: isSelected ? 'var(--ps-accent)' : '#ffffff',
                      }}
                    >
                      {member.name}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--ps-text-muted)',
                        marginTop: 2,
                      }}
                    >
                      {member.email} · {member.designation}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color:
                        member.role === 'admin'
                          ? 'var(--ps-accent)'
                          : 'var(--ps-text-muted)',
                      flexShrink: 0,
                    }}
                  >
                    {member.role === 'admin' ? 'Admin' : 'Staff'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'var(--ps-text-dim)' }}>
          Powershift Private Limited · Brigade Road, Bengaluru
        </div>
      </div>

      {/* Right Sign-In Pane (sits FIRST above the fold on mobile) */}
      <div className="login-form-pane">
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div className="mobile-only-brand">
            <PowershiftLogo height={22} variant="dark-ui" accentMark={true} />
            <span style={{ fontSize: 12, color: 'var(--ps-text-muted)', fontWeight: 500 }}>
              Team Ops
            </span>
          </div>

          <div style={{ marginBottom: 22 }}>
            <h2
              className="font-accent"
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 600,
                color: '#ffffff',
                letterSpacing: '-0.02em',
              }}
            >
              Sign in to Powershift
            </h2>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13.5,
                color: 'var(--ps-text-muted)',
              }}
            >
              Choose your role portal and enter your work email or ID
            </p>
          </div>

          {/* Underline Role Switcher */}
          <div
            className="tab-strip"
            style={{ width: '100%', marginBottom: 22 }}
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portalRole === 'staff'}
              onClick={() => handlePortalSwitch('staff')}
              className={`tab-btn ${portalRole === 'staff' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', paddingBottom: 11 }}
            >
              <User size={15} strokeWidth={1.6} />
              Staff portal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portalRole === 'admin'}
              onClick={() => handlePortalSwitch('admin')}
              className={`tab-btn ${portalRole === 'admin' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', paddingBottom: 11 }}
            >
              <ShieldCheck size={15} strokeWidth={1.6} />
              Admin portal
            </button>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: 'var(--ps-red-tint)',
                border: '1px solid rgba(255, 92, 92, 0.35)',
                color: '#ffd0d0',
                borderRadius: 8,
                padding: '10px 12px',
                fontSize: 13,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <AlertCircle
                  size={16}
                  strokeWidth={1.6}
                  style={{ marginTop: 2, flexShrink: 0, color: 'var(--ps-red)' }}
                />
                <span>{error}</span>
              </div>
              {suggestedRole && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSwitchAndRetry}
                  style={{ alignSelf: 'flex-start', marginLeft: 24 }}
                >
                  Switch to {suggestedRole === 'admin' ? 'Admin' : 'Staff'} portal &amp; sign in
                </button>
              )}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div className="field-group">
              <label className="field-label" htmlFor="login-identifier">
                Work email or employee ID
              </label>
              <input
                id="login-identifier"
                className="input"
                type="text"
                autoComplete="username"
                placeholder="rohan@powershift.in or PS-002"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError(null);
                  setSuggestedRole(null);
                }}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="login-password">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                    setSuggestedRole(null);
                  }}
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--ps-text-muted)',
                    cursor: 'pointer',
                    padding: 6,
                    display: 'flex',
                  }}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.6} />
                  ) : (
                    <Eye size={16} strokeWidth={1.6} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '13px 18px', marginTop: 4 }}
            >
              <Lock size={15} strokeWidth={1.6} />
              Sign in as {portalRole === 'admin' ? 'Admin' : 'Staff'}
              <ArrowRight size={15} strokeWidth={1.6} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
