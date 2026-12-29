import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit2,
  FileText,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { PayslipModal } from '../components/PayslipModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { PayrollEntry } from '../types';
import {
  exportToCSV,
  formatINR,
  formatMonthLabel,
  getTodayISO,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';

export const PayrollView: React.FC = () => {
  const {
    currentUser,
    staff,
    payroll,
    syncPayrollMonth,
    updatePayrollEntry,
    markMonthPaid,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | PayrollEntry['paymentStatus']
  >('ALL');
  const [search, setSearch] = useState('');

  // Slip modal
  const [slipTarget, setSlipTarget] = useState<PayrollEntry | null>(null);

  // Admin Edit Payroll Adjustment Modal
  const [editTarget, setEditTarget] = useState<PayrollEntry | null>(null);
  const [overtimePay, setOvertimePay] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [customLabel, setCustomLabel] = useState('');
  const [customAmt, setCustomAmt] = useState(0);
  const [lopDays, setLopDays] = useState(0);
  const [payStatus, setPayStatus] =
    useState<PayrollEntry['paymentStatus']>('Processed');
  const [paidOn, setPaidOn] = useState('');
  const [notes, setNotes] = useState('');

  const [confirmMarkPaid, setConfirmMarkPaid] = useState(false);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const monthEntries = useMemo(() => {
    return payroll
      .filter((p) => {
        if (!isAdmin && p.staffId !== currentUser?.id) return false;
        if (isAdmin && p.month !== selectedMonth) return false;
        if (!isAdmin && selectedMonth && p.month !== selectedMonth) {
          // For staff, allow selecting 'ALL' or a specific month
          return false;
        }
        if (statusFilter !== 'ALL' && p.paymentStatus !== statusFilter)
          return false;
        if (search.trim()) {
          const emp = staffMap.get(p.staffId);
          const hay = `${emp?.name ?? ''} ${p.staffId} ${emp?.department ?? ''}`.toLowerCase();
          if (!hay.includes(search.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) =>
        a.month !== b.month
          ? b.month.localeCompare(a.month)
          : a.staffId.localeCompare(b.staffId)
      );
  }, [
    payroll,
    isAdmin,
    currentUser,
    selectedMonth,
    statusFilter,
    search,
    staffMap,
  ]);

  const staffAllSlips = useMemo(() => {
    if (!currentUser) return [];
    return payroll
      .filter((p) => p.staffId === currentUser.id)
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [payroll, currentUser]);

  const totals = useMemo(() => {
    return monthEntries.reduce(
      (acc, p) => ({
        gross: acc.gross + p.grossEarnings,
        deductions: acc.deductions + p.totalDeductions,
        net: acc.net + p.netPay,
        paidCount: acc.paidCount + (p.paymentStatus === 'Paid' ? 1 : 0),
      }),
      { gross: 0, deductions: 0, net: 0, paidCount: 0 }
    );
  }, [monthEntries]);

  if (!currentUser) return null;

  const openEditModal = (entry: PayrollEntry) => {
    setEditTarget(entry);
    setOvertimePay(entry.overtimePay);
    setBonus(entry.bonus);
    setCustomLabel(entry.customDeductionLabel);
    setCustomAmt(entry.customDeductionAmount);
    setLopDays(entry.lopDays);
    setPayStatus(entry.paymentStatus);
    setPaidOn(entry.paidOn ?? getTodayISO());
    setNotes(entry.notes ?? '');
  };

  const handleSavePayrollEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    updatePayrollEntry(editTarget.id, {
      overtimePay,
      bonus,
      customDeductionLabel: customLabel,
      customDeductionAmount: customAmt,
      lopDays,
      paymentStatus: payStatus,
      paidOn: payStatus === 'Paid' ? paidOn || getTodayISO() : undefined,
      notes: notes.trim() || undefined,
    });
    setEditTarget(null);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `Powershift_Payroll_${selectedMonth}.csv`,
      [
        'Month',
        'Employee ID',
        'Employee Name',
        'Working Days',
        'Present Days',
        'Paid Leave',
        'LOP Days',
        'Base Salary',
        'HRA',
        'Allowances',
        'Overtime',
        'Bonus',
        'Gross Earnings',
        'PF',
        'TDS',
        'Prof Tax',
        'Custom Deduction',
        'LOP Deduction',
        'Total Deductions',
        'Net Pay',
        'Status',
      ],
      monthEntries.map((p) => {
        const emp = staffMap.get(p.staffId);
        return [
          p.month,
          p.staffId,
          emp?.name ?? p.staffId,
          p.workingDays,
          p.presentDays,
          p.paidLeaveDays,
          p.lopDays,
          p.baseSalary,
          p.hra,
          p.allowances,
          p.overtimePay,
          p.bonus,
          p.grossEarnings,
          p.pfDeduction,
          p.tdsDeduction,
          p.professionalTax,
          p.customDeductionAmount,
          p.lopDeduction,
          p.totalDeductions,
          p.netPay,
          p.paymentStatus,
        ];
      })
    );
  };

  // STAFF PAYSLIPS VIEW
  if (!isAdmin) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="page-title">My Salary Payslips</h1>
            <p className="page-subtitle">
              View monthly earnings &amp; deductions or download your official Powershift PDF payslip.
            </p>
          </div>
        </div>

        <div className="grid-3">
          {staffAllSlips.map((entry) => (
            <div
              key={entry.id}
              className="panel"
              style={{
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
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
                  <div
                    className="font-accent"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--ps-accent)',
                      letterSpacing: '0.07em',
                    }}
                  >
                    {entry.id}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginTop: 2 }}>
                    {formatMonthLabel(entry.month)}
                  </div>
                </div>
                <StatusBadge status={entry.paymentStatus} />
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  padding: '12px 0',
                  borderTop: '1px solid var(--ps-border)',
                  borderBottom: '1px solid var(--ps-border)',
                  fontSize: 13,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--ps-text-muted)' }}>Gross Earnings</span>
                  <strong className="tabular-nums" style={{ color: '#fff' }}>
                    {formatINR(entry.grossEarnings)}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--ps-text-muted)' }}>Total Deductions</span>
                  <strong className="tabular-nums" style={{ color: 'var(--ps-red)' }}>
                    -{formatINR(entry.totalDeductions)}
                  </strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 4,
                    paddingTop: 6,
                    borderTop: '1px dashed var(--ps-border)',
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#fff' }}>Net Pay</span>
                  <strong
                    className="font-accent tabular-nums"
                    style={{ fontSize: 17, color: 'var(--ps-accent)' }}
                  >
                    {formatINR(entry.netPay)}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => downloadPayslipPDF(entry, currentUser)}
                >
                  <Download size={14} />
                  Download PDF
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSlipTarget(entry)}
                >
                  <FileText size={14} />
                  Slip
                </button>
              </div>
            </div>
          ))}
        </div>

        <PayslipModal
          entry={slipTarget}
          staff={currentUser}
          onClose={() => setSlipTarget(null)}
        />
      </div>
    );
  }

  // ADMIN PAYROLL MANAGEMENT VIEW
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Payroll &amp; Payslip Management</h1>
          <p className="page-subtitle">
            Auto-calculate net pay from attendance &amp; salary structures, adjust bonuses or deductions, and generate PDF payslips.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => syncPayrollMonth(selectedMonth)}
          >
            <RefreshCw size={14} />
            Sync / Calculate Month
          </button>
          <button className="btn btn-ghost btn-sm" onClick={handleExportCSV}>
            <Download size={14} />
            Export CSV
          </button>
          {monthEntries.length > 0 && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setConfirmMarkPaid(true)}
            >
              <CheckCircle2 size={14} />
              Mark All Paid
            </button>
          )}
        </div>
      </div>

      {/* Payroll Totals */}
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Gross Payroll</span>
            <Wallet size={15} color="var(--ps-accent)" />
          </div>
          <div className="stat-card-value tabular-nums">{formatINR(totals.gross)}</div>
          <div className="stat-card-sub">{formatMonthLabel(selectedMonth)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Total Deductions</span>
            <Wallet size={15} color="var(--ps-red)" />
          </div>
          <div className="stat-card-value tabular-nums" style={{ color: 'var(--ps-red)' }}>
            {formatINR(totals.deductions)}
          </div>
          <div className="stat-card-sub">PF, TDS, PT, Custom &amp; LOP</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Total Net Payable</span>
            <Wallet size={15} color="var(--ps-green)" />
          </div>
          <div className="stat-card-value tabular-nums" style={{ color: 'var(--ps-accent)' }}>
            {formatINR(totals.net)}
          </div>
          <div className="stat-card-sub">{monthEntries.length} employee payslips</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">
            <span>Disbursement Status</span>
            <CheckCircle2 size={15} color="var(--ps-green)" />
          </div>
          <div className="stat-card-value tabular-nums">
            {totals.paidCount} / {monthEntries.length}
          </div>
          <div className="stat-card-sub">Slips marked as Paid</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <input
          className="input"
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          style={{ width: 'auto', minWidth: 165 }}
        />

        <select
          className="select"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'ALL' | PayrollEntry['paymentStatus']
            )
          }
          style={{ width: 'auto', minWidth: 150 }}
        >
          <option value="ALL">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Processed">Processed</option>
          <option value="Paid">Paid</option>
        </select>

        <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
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
            placeholder="Search employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>
      </div>

      {/* Payroll Table */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Days (P / LOP)</th>
                <th>Gross + Bonus/OT</th>
                <th>Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Payslip &amp; Edit</th>
              </tr>
            </thead>
            <tbody>
              {monthEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: 38, color: 'var(--ps-text-muted)' }}
                  >
                    No payroll generated for {formatMonthLabel(selectedMonth)} yet. Click{' '}
                    <strong style={{ color: 'var(--ps-accent)' }}>
                      Sync / Calculate Month
                    </strong>{' '}
                    above to generate entries automatically.
                  </td>
                </tr>
              ) : (
                monthEntries.map((entry) => {
                  const emp = staffMap.get(entry.staffId);
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>
                          {emp?.name ?? entry.staffId}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                          {entry.staffId} • {emp?.department}
                        </div>
                      </td>
                      <td className="tabular-nums">
                        <div>
                          {entry.presentDays + entry.paidLeaveDays} / {entry.workingDays} paid
                        </div>
                        {entry.lopDays > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--ps-red)' }}>
                            {entry.lopDays} LOP day(s)
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums">
                        <div style={{ fontWeight: 600, color: '#fff' }}>
                          {formatINR(entry.grossEarnings)}
                        </div>
                        {(entry.bonus > 0 || entry.overtimePay > 0) && (
                          <div style={{ fontSize: 11, color: 'var(--ps-green)' }}>
                            +{formatINR(entry.bonus + entry.overtimePay)} OT/Bonus
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums" style={{ color: 'var(--ps-red)' }}>
                        -{formatINR(entry.totalDeductions)}
                      </td>
                      <td
                        className="font-accent tabular-nums"
                        style={{ fontWeight: 700, fontSize: 15, color: 'var(--ps-accent)' }}
                      >
                        {formatINR(entry.netPay)}
                      </td>
                      <td>
                        <StatusBadge status={entry.paymentStatus} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn-icon"
                            onClick={() => openEditModal(entry)}
                            title="Adjust overtime, bonus, deductions, or status"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '6px 10px' }}
                            onClick={() => setSlipTarget(entry)}
                          >
                            <FileText size={13} />
                            Slip
                          </button>
                          {emp && (
                            <button
                              className="btn btn-primary btn-sm"
                              style={{ padding: '6px 10px' }}
                              onClick={() => downloadPayslipPDF(entry, emp)}
                              title="Download PDF Payslip"
                            >
                              <Download size={13} />
                              PDF
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Payroll Adjustment Modal */}
      {editTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                Adjust Payroll — {staffMap.get(editTarget.staffId)?.name} (
                {formatMonthLabel(editTarget.month)})
              </h3>
              <button className="btn-icon" onClick={() => setEditTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSavePayrollEdit}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Overtime Pay (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={overtimePay}
                      onChange={(e) => setOvertimePay(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Bonus / Incentive (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={bonus}
                      onChange={(e) => setBonus(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Custom Deduction Label</label>
                    <input
                      className="input"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Custom Deduction Amount (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={customAmt}
                      onChange={(e) => setCustomAmt(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">LOP Days Override</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      step="0.5"
                      min="0"
                      max={editTarget.workingDays}
                      value={lopDays}
                      onChange={(e) => setLopDays(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Payment Status</label>
                    <select
                      className="select"
                      value={payStatus}
                      onChange={(e) =>
                        setPayStatus(
                          e.target.value as PayrollEntry['paymentStatus']
                        )
                      }
                    >
                      <option value="Draft">Draft</option>
                      <option value="Processed">Processed</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                </div>
                {payStatus === 'Paid' && (
                  <div className="field-group">
                    <label className="field-label">Paid On Date</label>
                    <input
                      className="input"
                      type="date"
                      value={paidOn}
                      onChange={(e) => setPaidOn(e.target.value)}
                    />
                  </div>
                )}
                <div className="field-group">
                  <label className="field-label">Payslip Remarks</label>
                  <input
                    className="input"
                    placeholder="Optional note displayed on payslip..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Recalculate &amp; Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PayslipModal
        entry={slipTarget}
        staff={slipTarget ? staffMap.get(slipTarget.staffId) ?? null : null}
        onClose={() => setSlipTarget(null)}
      />

      <ConfirmModal
        open={confirmMarkPaid}
        title="Finalize & Mark Month Paid?"
        description={`Mark all ${monthEntries.length} payroll slips for ${formatMonthLabel(
          selectedMonth
        )} as Paid?`}
        confirmLabel="Mark All Paid"
        danger={false}
        onConfirm={() => {
          markMonthPaid(selectedMonth);
          setConfirmMarkPaid(false);
        }}
        onCancel={() => setConfirmMarkPaid(false)}
      />
    </div>
  );
};
