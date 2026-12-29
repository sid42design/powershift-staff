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

  const handlePortalSwitch = (role: Role) => {
    setPortalRole(role);
    setError(null);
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
    const res = login(identifier, password, portalRole);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
    }
  };

  const demoStaffList = staff.filter((s) => s.status === 'Active').slice(0, 4);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#000000',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Powershift Accent Ticker */}
      <div className="top-ticker">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>POWERSHIFT INTERNAL OPS</span>
          <span style={{ opacity: 0.55 }}>•</span>
          <span>ATTENDANCE, LEAVE, HOLIDAYS &amp; PAYROLL</span>
        </div>
        <span className="tabular-nums">BENGALURU HQ &amp; REMOTE TEAM</span>
      </div>

      {/* Main Split Container */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 20px',
          background:
            'radial-gradient(circle at 50% 0%, rgba(188, 225, 58, 0.08) 0%, rgba(0, 0, 0, 0) 52%)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 960,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            border: '1px solid var(--ps-border)',
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: '#0c0c0c',
          }}
        >
          {/* Left Brand Column */}
          <div
            style={{
              padding: '38px 34px',
              backgroundColor: '#080808',
              borderRight: '1px solid var(--ps-border)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 32,
            }}
          >
            <div>
              <PowershiftLogo height={28} variant="dark-ui" accentMark={true} />
              <div
                className="font-accent"
                style={{
                  marginTop: 28,
                  fontSize: 30,
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacing: '-0.03em',
                  color: '#ffffff',
                }}
              >
                Staff &amp; Payroll
                <br />
                Command Center.
              </div>
              <p
                style={{
                  marginTop: 14,
                  fontSize: 14,
                  color: 'var(--ps-text-muted)',
                  lineHeight: 1.6,
                  maxWidth: 360,
                }}
              >
                Unified workspace for the Powershift team to log daily shifts,
                request time off, track company holidays, and download monthly
                salary slips.
              </p>
            </div>

            {/* Quick Demo Account Switcher */}
            <div>
              <div
                className="font-accent"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: 'var(--ps-accent)',
                  marginBottom: 10,
                }}
              >
                QUICK TEST CREDENTIALS (PASS: password123)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {demoStaffList.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      setPortalRole(member.role);
                      setIdentifier(member.email);
                      setPassword(member.password);
                      setError(null);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: 8,
                      border:
                        identifier.toLowerCase() === member.email.toLowerCase()
                          ? '1px solid var(--ps-accent)'
                          : '1px solid var(--ps-border)',
                      backgroundColor:
                        identifier.toLowerCase() === member.email.toLowerCase()
                          ? 'var(--ps-accent-tint)'
                          : '#121212',
                      color: 'var(--ps-text)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
                        {member.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                        {member.email} • {member.designation}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        member.role === 'admin' ? 'badge-accent' : 'badge-neutral'
                      }`}
                    >
                      {member.role.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sign-In Column */}
          <div style={{ padding: '38px 34px', backgroundColor: '#121212' }}>
            <div style={{ marginBottom: 22 }}>
              <div
                className="font-accent"
                style={{ fontSize: 20, fontWeight: 700, color: '#ffffff' }}
              >
                Sign in to your portal
              </div>
              <div style={{ fontSize: 13, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                Select your role portal and enter your Powershift credentials.
              </div>
            </div>

            {/* Role Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                padding: 4,
                backgroundColor: '#090909',
                border: '1px solid var(--ps-border)',
                borderRadius: 10,
                marginBottom: 22,
              }}
            >
              <button
                type="button"
                onClick={() => handlePortalSwitch('staff')}
                className="font-accent"
                style={{
                  padding: '10px 12px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor:
                    portalRole === 'staff' ? 'var(--ps-accent)' : 'transparent',
                  color: portalRole === 'staff' ? '#000000' : 'var(--ps-text-muted)',
                  transition: 'all 140ms ease',
                }}
              >
                <User size={15} />
                Staff Portal
              </button>
              <button
                type="button"
                onClick={() => handlePortalSwitch('admin')}
                className="font-accent"
                style={{
                  padding: '10px 12px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor:
                    portalRole === 'admin' ? 'var(--ps-accent)' : 'transparent',
                  color: portalRole === 'admin' ? '#000000' : 'var(--ps-text-muted)',
                  transition: 'all 140ms ease',
                }}
              >
                <ShieldCheck size={15} />
                Admin Portal
              </button>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  backgroundColor: 'var(--ps-red-tint)',
                  border: '1px solid rgba(255, 79, 79, 0.4)',
                  color: '#ffb4b4',
                  borderRadius: 8,
                  padding: '10px 12px',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                <AlertCircle size={16} style={{ marginTop: 2, flexShrink: 0, color: 'var(--ps-red)' }} />
                <span>{error}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div className="field-group">
                <label className="field-label" htmlFor="login-identifier">
                  Work Email or Employee ID
                </label>
                <input
                  id="login-identifier"
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. rohan@powershift.in or PS-002"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError(null);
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
                    }}
                    style={{ paddingRight: 40 }}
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
                      padding: 4,
                      display: 'flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '13px 18px', marginTop: 4 }}
              >
                <Lock size={15} />
                Sign in to {portalRole === 'admin' ? 'Admin' : 'Staff'} Portal
                <ArrowRight size={15} />
              </button>
            </form>

            <div
              style={{
                marginTop: 22,
                paddingTop: 16,
                borderTop: '1px solid var(--ps-border)',
                fontSize: 12,
                color: 'var(--ps-text-dim)',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span>Made for motor community © 2026 Powershift</span>
              <span>Role-protected local session</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
