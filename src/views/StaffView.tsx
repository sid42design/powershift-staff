import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Users, Wallet, X } from 'lucide-react';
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

  // Form state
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
      <div className="panel" style={{ padding: 32, textAlign: 'center' }}>
        Admin access required to manage team profiles and salary structures.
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
      setFormError('Name, email, and designation are required.');
      return;
    }
    const duplicateEmail = staff.find(
      (s) =>
        s.email.toLowerCase() === email.trim().toLowerCase() && s.id !== editing?.id
    );
    if (duplicateEmail) {
      setFormError('Another staff profile already uses that email.');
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Team Profiles &amp; Salary Structures</h1>
          <p className="page-subtitle">
            Manage employee profiles, role access, and base compensation templates.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} />
          Add Staff Member
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid-3">
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Total Staff</span>
            <Users size={15} color="var(--ps-accent)" />
          </div>
          <div className="stat-card-value tabular-nums">{staff.length}</div>
          <div className="stat-card-sub">
            {activeMembers.length} active • {staff.length - activeMembers.length} inactive
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Monthly Fixed Gross Commitment</span>
            <Wallet size={15} color="var(--ps-green)" />
          </div>
          <div className="stat-card-value tabular-nums">{formatINR(totalMonthlyCTC)}</div>
          <div className="stat-card-sub">Across active employees</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Departments</span>
            <Users size={15} color="var(--ps-blue)" />
          </div>
          <div className="stat-card-value tabular-nums">{departments.length}</div>
          <div className="stat-card-sub">Operations, Design, E-Commerce &amp; Fulfillment</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ps-text-dim)',
            }}
          />
          <input
            className="input"
            placeholder="Search name, ID, role, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        <select
          className="select"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          style={{ width: 'auto', minWidth: 170 }}
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | 'Active' | 'Inactive')
          }
          style={{ width: 'auto', minWidth: 140 }}
        >
          <option value="ALL">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Staff Table */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role &amp; Dept</th>
                <th>Location</th>
                <th>Gross Salary</th>
                <th>Base Net Pay</th>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          className="font-accent"
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 7,
                            backgroundColor:
                              m.role === 'admin' ? 'var(--ps-accent)' : '#252525',
                            color: m.role === 'admin' ? '#000' : '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: 12,
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(m.name)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#fff' }}>
                            {m.name}{' '}
                            <span
                              className="tabular-nums"
                              style={{ fontSize: 11, color: 'var(--ps-text-muted)' }}
                            >
                              ({m.id})
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                            {m.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#fff' }}>
                        {m.designation}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                        {m.department} •{' '}
                        <span
                          style={{
                            color:
                              m.role === 'admin'
                                ? 'var(--ps-accent)'
                                : 'var(--ps-text-muted)',
                            fontWeight: 700,
                          }}
                        >
                          {m.role.toUpperCase()}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div>{m.location}</div>
                      <div style={{ fontSize: 11, color: 'var(--ps-text-dim)' }}>
                        Joined {formatDate(m.joinDate)}
                      </div>
                    </td>
                    <td className="font-accent tabular-nums" style={{ fontWeight: 600 }}>
                      {formatINR(gross)}
                    </td>
                    <td
                      className="font-accent tabular-nums"
                      style={{ fontWeight: 700, color: 'var(--ps-accent)' }}
                    >
                      {formatINR(net)}
                    </td>
                    <td>
                      <StatusBadge status={m.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn-icon"
                          onClick={() => openEdit(m)}
                          title="Edit profile & salary"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn-icon danger"
                          onClick={() => setDeleteTarget(m)}
                          title="Remove employee"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Staff & Salary Modal */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card wide">
            <div className="modal-header">
              <h3 className="modal-title">
                {editing
                  ? `Edit Profile & Salary — ${editing.name} (${editing.id})`
                  : 'Add New Staff Member'}
              </h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ gap: 20 }}>
                {formError && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--ps-red-tint)',
                      color: '#ffb4b4',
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
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: 'var(--ps-accent)',
                      letterSpacing: '0.07em',
                      marginBottom: 12,
                    }}
                  >
                    1. PROFILE &amp; ACCESS DETAILS
                  </div>
                  <div className="grid-3">
                    <div className="field-group">
                      <label className="field-label">Full Name</label>
                      <input
                        className="input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Work Email</label>
                      <input
                        className="input"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Login Password</label>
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
                      <label className="field-label">Location</label>
                      <input
                        className="input"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Join Date</label>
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
                      <label className="field-label">Bank Account</label>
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

                <div style={{ borderTop: '1px solid var(--ps-border)', paddingTop: 16 }}>
                  <div
                    className="font-accent"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: 'var(--ps-accent)',
                      letterSpacing: '0.07em',
                      marginBottom: 12,
                    }}
                  >
                    2. MONTHLY SALARY STRUCTURE (INR)
                  </div>
                  <div className="grid-3">
                    <div className="field-group">
                      <label className="field-label">Base Salary (₹)</label>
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
                      <label className="field-label">PF Deduction (₹)</label>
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
                      <label className="field-label">TDS Deduction (₹)</label>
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
                      <label className="field-label">Professional Tax (₹)</label>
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
                      <label className="field-label">Custom Deduction Label</label>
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
                      <label className="field-label">Custom Deduction Amount (₹)</label>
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

                  {/* Live Compensation Preview */}
                  <div
                    style={{
                      marginTop: 14,
                      padding: '12px 16px',
                      borderRadius: 10,
                      backgroundColor: '#101010',
                      border: '1px solid var(--ps-border)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Fixed Gross:{' '}
                      </span>
                      <strong className="font-accent tabular-nums" style={{ color: '#fff' }}>
                        {formatINR(grossPreview)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Standard Deductions:{' '}
                      </span>
                      <strong
                        className="font-accent tabular-nums"
                        style={{ color: 'var(--ps-red)' }}
                      >
                        -{formatINR(dedPreview)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        Estimated Base Net Pay:{' '}
                      </span>
                      <strong
                        className="font-accent tabular-nums"
                        style={{ color: 'var(--ps-accent)', fontSize: 15 }}
                      >
                        {formatINR(netPreview)}
                      </strong>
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
                  {editing ? 'Save Profile & Salary' : 'Create Staff Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Staff Member?"
        description={`Permanently delete ${deleteTarget?.name} (${deleteTarget?.id}) and their attendance, leave, and payroll history?`}
        confirmLabel="Remove Employee"
        danger={true}
        onConfirm={() => {
          if (deleteTarget) deleteStaffMember(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
