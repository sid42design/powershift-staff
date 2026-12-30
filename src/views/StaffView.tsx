import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { Role, SalaryStructure, StaffMember } from '../types';
import { formatDate, formatINR, getInitials, getTodayISO } from '../utils/format';

const emptySalary: SalaryStructure = {
  baseSalary: 35000,
  hra: 14000,
  allowances: 7000,
  pfDeduction: 1800,
  tdsDeduction: 1200,
  professionalTax: 200,
  customDeductionLabel: 'Group Health Cover',
  customDeductionAmount: 500,
};

export const StaffView: React.FC = () => {
  const { currentUser, staff, saveStaffMember, deleteStaffMember } = useApp();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState<Role>('staff');
  const [department, setDepartment] = useState('Design & Merch');
  const [designation, setDesignation] = useState('');
  const [location, setLocation] = useState('Bengaluru HQ');
  const [phone, setPhone] = useState('+91 ');
  const [joinDate, setJoinDate] = useState(getTodayISO());
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [bankAccount, setBankAccount] = useState('');
  const [pan, setPan] = useState('');
  const [uan, setUan] = useState('');
  const [salary, setSalary] = useState<SalaryStructure>(emptySalary);
  const [formError, setFormError] = useState('');

  const departments = useMemo(
    () => Array.from(new Set(staff.map((s) => s.department))).sort(),
    [staff]
  );

  const filtered = useMemo(() => {
    return staff.filter((s) => {
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (search.trim()) {
        const hay = `${s.name} ${s.id} ${s.email} ${s.designation} ${s.department}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [staff, deptFilter, statusFilter, search]);

  const activeMembers = staff.filter((s) => s.status === 'Active');
  const totalMonthlyCTC = activeMembers.reduce(
    (sum, s) => sum + s.salary.baseSalary + s.salary.hra + s.salary.allowances,
    0
  );

  if (currentUser?.role !== 'admin') {
    return (
      <div style={{ padding: '40px 0', color: 'var(--ps-text-muted)' }}>
        Admin access is required to manage team profiles and compensation.
      </div>
    );
  }

  const openAdd = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setPassword('password123');
    setRole('staff');
    setDepartment('Design & Merch');
    setDesignation('');
    setLocation('Bengaluru HQ');
    setPhone('+91 98');
    setJoinDate(getTodayISO());
    setStatus('Active');
    setBankAccount('HDFC •••• 1001');
    setPan('');
    setUan('');
    setSalary({ ...emptySalary });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (m: StaffMember) => {
    setEditing(m);
    setName(m.name);
    setEmail(m.email);
    setPassword(m.password);
    setRole(m.role);
    setDepartment(m.department);
    setDesignation(m.designation);
    setLocation(m.location);
    setPhone(m.phone);
    setJoinDate(m.joinDate);
    setStatus(m.status);
    setBankAccount(m.bankAccount);
    setPan(m.pan);
    setUan(m.uan);
    setSalary({ ...m.salary });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !designation.trim()) {
      setFormError('Enter full name, work email, and designation');
      return;
    }
    const duplicateEmail = staff.find(
      (s) =>
        s.email.toLowerCase() === email.trim().toLowerCase() && s.id !== editing?.id
    );
    if (duplicateEmail) {
      setFormError('Another profile already uses that email address');
      return;
    }

    saveStaffMember({
      id: editing?.id,
      name: name.trim(),
      email: email.trim(),
      password: password.trim() || 'password123',
      role,
      department: department.trim() || 'Operations',
      designation: designation.trim(),
      location: location.trim() || 'Bengaluru HQ',
      phone: phone.trim(),
      joinDate,
      status,
      bankAccount: bankAccount.trim() || 'Pending KYC',
      pan: pan.trim().toUpperCase() || 'PENDING',
      uan: uan.trim() || 'PENDING',
      leaveBalances: editing?.leaveBalances ?? { casual: 8, sick: 6, earned: 10 },
      salary,
    });
    setModalOpen(false);
  };

  const grossPreview = salary.baseSalary + salary.hra + salary.allowances;
  const dedPreview =
    salary.pfDeduction +
    salary.tdsDeduction +
    salary.professionalTax +
    salary.customDeductionAmount;
  const netPreview = Math.max(0, grossPreview - dedPreview);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team &amp; compensation</h1>
          <p className="page-subtitle">
            Manage staff profiles, portal access, and monthly salary structures
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} strokeWidth={1.5} />
            Add team member
          </button>
        </div>
      </div>

      {/* Distinct Metric Band */}
      <section className="section-band" aria-label="Team summary">
        <div className="metric-strip cols-3">
          <div className="metric-cell">
            <div className="metric-label">Team size</div>
            <div className="metric-value tabular-nums">{staff.length}</div>
            <div className="metric-sub">
              {activeMembers.length} active · {staff.length - activeMembers.length} inactive
            </div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">Monthly fixed gross</div>
            <div className="metric-value tabular-nums">{formatINR(totalMonthlyCTC)}</div>
            <div className="metric-sub">Across active staff</div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">Departments</div>
            <div className="metric-value tabular-nums">{departments.length}</div>
            <div className="metric-sub">Active functional teams</div>
          </div>
        </div>
      </section>

      <section className="section-block" style={{ gap: 16 }}>
        <div className="section-head">
          <h2 className="section-title">Employee directory</h2>
          <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
            {filtered.length} member{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Filter Row */}
        <div className="filter-row">
          <div className="filter-search" style={{ maxWidth: 320 }}>
            <Search
              size={16}
              strokeWidth={1.5}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ps-text-dim)',
              }}
            />
            <input
              className="input"
              placeholder="Search team"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>

          <select
            className="select filter-control"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
          >
            <option value="ALL">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            className="select filter-control"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'Active' | 'Inactive')
            }
            aria-label="Filter by status"
          >
            <option value="ALL">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Desktop Staff Table */}
        <div className="table-wrap desktop-table-only">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role &amp; department</th>
                <th>Location</th>
                <th>Gross pay</th>
                <th>Monthly net</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => {
                const gross =
                  m.salary.baseSalary + m.salary.hra + m.salary.allowances;
                const ded =
                  m.salary.pfDeduction +
                  m.salary.tdsDeduction +
                  m.salary.professionalTax +
                  m.salary.customDeductionAmount;
                const net = Math.max(0, gross - ded);
                return (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          className="font-accent"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            backgroundColor:
                              m.role === 'admin' ? 'var(--ps-accent-tint)' : 'var(--ps-bg-elevated)',
                            border: `1px solid ${
                              m.role === 'admin' ? 'var(--ps-accent-border)' : 'var(--ps-hairline)'
                            }`,
                            color: m.role === 'admin' ? 'var(--ps-accent)' : '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 500,
                            fontSize: 12,
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(m.name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, color: '#fff' }}>
                            {m.name}{' '}
                            <span
                              className="tabular-nums"
                              style={{ fontSize: 12, color: 'var(--ps-text-muted)', fontWeight: 400 }}
                            >
                              {m.id}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                            {m.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#fff' }}>
                        {m.designation}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {m.department} ·{' '}
                        <span
                          style={{
                            color:
                              m.role === 'admin'
                                ? 'var(--ps-accent)'
                                : 'var(--ps-text-muted)',
                            fontWeight: 500,
                          }}
                        >
                          {m.role === 'admin' ? 'Admin' : 'Staff'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div>{m.location}</div>
                      <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-dim)' }}>
                        Joined {formatDate(m.joinDate)}
                      </div>
                    </td>
                    <td className="font-accent tabular-nums" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                      {formatINR(gross)}
                    </td>
                    <td
                      className="font-accent tabular-nums"
                      style={{ fontWeight: 500, color: 'var(--ps-accent)', whiteSpace: 'nowrap' }}
                    >
                      {formatINR(net)}
                    </td>
                    <td>
                      <StatusBadge status={m.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          className="btn-icon"
                          onClick={() => openEdit(m)}
                          title="Edit profile and salary"
                          aria-label="Edit profile and salary"
                        >
                          <Edit2 size={14} strokeWidth={1.5} />
                        </button>
                        <button
                          className="btn-icon danger"
                          onClick={() => setDeleteTarget(m)}
                          title="Remove profile"
                          aria-label="Remove profile"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Staff List */}
        <div className="mobile-row-list">
          {filtered.map((m) => {
            const gross =
              m.salary.baseSalary + m.salary.hra + m.salary.allowances;
            const ded =
              m.salary.pfDeduction +
              m.salary.tdsDeduction +
              m.salary.professionalTax +
              m.salary.customDeductionAmount;
            const net = Math.max(0, gross - ded);
            return (
              <div key={m.id} className="mobile-row-item">
                <div className="mobile-row-top">
                  <div>
                    <div style={{ fontWeight: 500, color: '#fff' }}>
                      {m.name} <span style={{ color: 'var(--ps-text-muted)', fontWeight: 400 }}>{m.id}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                      {m.designation} · {m.department}
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>

                <div className="mobile-row-meta">
                  <div>
                    <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Gross pay</div>
                    <div className="font-accent tabular-nums" style={{ color: '#fff' }}>
                      {formatINR(gross)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Monthly net</div>
                    <div className="font-accent tabular-nums" style={{ color: 'var(--ps-accent)', fontWeight: 500 }}>
                      {formatINR(net)}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                  {m.email} · {m.location}
                </div>

                <div className="mobile-row-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEdit(m)}
                  >
                    <Edit2 size={14} strokeWidth={1.5} />
                    Edit profile
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(m)}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add/Edit Staff & Salary Modal */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card wide">
            <div className="modal-header">
              <h3 className="modal-title">
                {editing
                  ? `${editing.name} (${editing.id})`
                  : 'Add team member'}
              </h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ gap: 20 }}>
                {formError && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'var(--ps-red-tint)',
                      color: '#ffd0d0',
                      fontSize: 13,
                    }}
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <div
                    className="font-accent"
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--ps-accent)',
                      marginBottom: 12,
                    }}
                  >
                    Profile &amp; portal access
                  </div>
                  <div className="grid-3">
                    <div className="field-group">
                      <label className="field-label">Full name</label>
                      <input
                        className="input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Work email</label>
                      <input
                        className="input"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Password</label>
                      <input
                        className="input"
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Role</label>
                      <select
                        className="select"
                        value={role}
                        onChange={(e) => setRole(e.target.value as Role)}
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label">Department</label>
                      <input
                        className="input"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Designation</label>
                      <input
                        className="input"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Work location</label>
                      <input
                        className="input"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Join date</label>
                      <input
                        className="input"
                        type="date"
                        value={joinDate}
                        onChange={(e) => setJoinDate(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Status</label>
                      <select
                        className="select"
                        value={status}
                        onChange={(e) =>
                          setStatus(e.target.value as 'Active' | 'Inactive')
                        }
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label">Bank account</label>
                      <input
                        className="input"
                        value={bankAccount}
                        onChange={(e) => setBankAccount(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">PAN</label>
                      <input
                        className="input"
                        value={pan}
                        onChange={(e) => setPan(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">PF UAN</label>
                      <input
                        className="input"
                        value={uan}
                        onChange={(e) => setUan(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--ps-hairline)', paddingTop: 16 }}>
                  <div
                    className="font-accent"
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--ps-accent)',
                      marginBottom: 12,
                    }}
                  >
                    Monthly salary structure
                  </div>
                  <div className="grid-3">
                    <div className="field-group">
                      <label className="field-label">Base salary (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.baseSalary}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            baseSalary: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">HRA (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.hra}
                        onChange={(e) =>
                          setSalary((s) => ({ ...s, hra: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Allowances (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.allowances}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            allowances: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">PF deduction (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.pfDeduction}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            pfDeduction: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">TDS deduction (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.tdsDeduction}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            tdsDeduction: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Professional tax (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.professionalTax}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            professionalTax: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Custom deduction label</label>
                      <input
                        className="input"
                        value={salary.customDeductionLabel ?? ''}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            customDeductionLabel: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Custom deduction (₹)</label>
                      <input
                        className="input tabular-nums"
                        type="number"
                        min="0"
                        value={salary.customDeductionAmount}
                        onChange={(e) =>
                          setSalary((s) => ({
                            ...s,
                            customDeductionAmount: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {/* Hairline Compensation Preview */}
                  <div
                    style={{
                      marginTop: 16,
                      paddingTop: 16,
                      borderTop: '1px solid var(--ps-hairline)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 16,
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Fixed gross:{' '}
                      </span>
                      <span className="font-accent tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                        {formatINR(grossPreview)}
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Deductions:{' '}
                      </span>
                      <span
                        className="font-accent tabular-nums"
                        style={{ color: 'var(--ps-red)', fontWeight: 500 }}
                      >
                        −{formatINR(dedPreview)}
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Monthly net pay:{' '}
                      </span>
                      <span
                        className="font-accent tabular-nums"
                        style={{ color: 'var(--ps-accent)', fontSize: 15, fontWeight: 500 }}
                      >
                        {formatINR(netPreview)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editing ? 'Save changes' : 'Add team member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove team member"
        description={`Delete ${deleteTarget?.name} (${deleteTarget?.id}) along with their attendance, leave, and payroll history.`}
        confirmLabel="Remove profile"
        danger={true}
        onConfirm={() => {
          if (deleteTarget) deleteStaffMember(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};
