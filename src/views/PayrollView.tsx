import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit2,
  FileText,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { NavContext } from '../App';
import { ConfirmModal } from '../components/ConfirmModal';
import { PayslipModal } from '../components/PayslipModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { PayrollEntry } from '../types';
import {
  exportToCSV,
  formatDate,
  formatINR,
  formatMonthLabel,
  getTodayISO,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';

interface PayrollViewProps {
  navContext?: NavContext | null;
}

export const PayrollView: React.FC<PayrollViewProps> = ({ navContext }) => {
  const {
    currentUser,
    staff,
    payroll,
    syncPayrollMonth,
    updatePayrollEntry,
    markMonthPaid,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';
  const [selectedMonth, setSelectedMonth] = useState(
    navContext?.payrollMonth ?? '2026-12'
  );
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
    const latestSlip = staffAllSlips[0];
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">Payslips</h1>
            <p className="page-subtitle">Monthly earnings, deductions, and A4 PDF slips</p>
          </div>
          {latestSlip && (
            <div className="page-actions">
              <button
                className="btn btn-primary"
                onClick={() => downloadPayslipPDF(latestSlip, currentUser)}
              >
                <Download size={16} strokeWidth={1.5} />
                Download latest PDF
              </button>
            </div>
          )}
        </div>

        {latestSlip && (
          <section className="section-band" aria-label="Latest payslip summary">
            <div className="metric-strip">
              <div className="metric-cell">
                <div className="metric-label">Latest cycle</div>
                <div className="metric-value" style={{ fontSize: 20 }}>
                  {formatMonthLabel(latestSlip.month)}
                </div>
                <div className="metric-sub">{latestSlip.paymentStatus}</div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Gross earnings</div>
                <div className="metric-value tabular-nums">
                  {formatINR(latestSlip.grossEarnings)}
                </div>
                <div className="metric-sub">Fixed + OT/bonus</div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Deductions</div>
                <div className="metric-value tabular-nums" style={{ color: 'var(--ps-red)' }}>
                  −{formatINR(latestSlip.totalDeductions)}
                </div>
                <div className="metric-sub">PF, TDS, PT &amp; LOP</div>
              </div>
              <div className="metric-cell">
                <div className="metric-label">Net pay</div>
                <div className="metric-value tabular-nums" style={{ color: 'var(--ps-accent)' }}>
                  {formatINR(latestSlip.netPay)}
                </div>
                <div className="metric-sub">{currentUser.bankAccount}</div>
              </div>
            </div>
          </section>
        )}

        <section className="section-block" style={{ gap: 16 }}>
          <div className="section-head">
            <h2 className="section-title">History</h2>
            <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
              {staffAllSlips.length}
            </span>
          </div>

          <div className="table-wrap desktop-table-only">
            <table className="ps-table">
              <thead>
                <tr>
                  <th>Pay period</th>
                  <th>Days paid</th>
                  <th>Gross earnings</th>
                  <th>Deductions</th>
                  <th>Net pay</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffAllSlips.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                    >
                      No payslips issued yet
                    </td>
                  </tr>
                ) : (
                  staffAllSlips.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {formatMonthLabel(entry.month)}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {entry.id}
                          {entry.paidOn ? ` · Paid ${formatDate(entry.paidOn)}` : ''}
                        </div>
                      </td>
                      <td className="tabular-nums">
                        {entry.presentDays + entry.paidLeaveDays} / {entry.workingDays}
                      </td>
                      <td className="font-accent tabular-nums" style={{ color: '#fff', whiteSpace: 'nowrap' }}>
                        {formatINR(entry.grossEarnings)}
                      </td>
                      <td className="font-accent tabular-nums" style={{ color: 'var(--ps-red)', whiteSpace: 'nowrap' }}>
                        −{formatINR(entry.totalDeductions)}
                      </td>
                      <td
                        className="font-accent tabular-nums"
                        style={{ fontWeight: 500, fontSize: 15, color: '#fff', whiteSpace: 'nowrap' }}
                      >
                        {formatINR(entry.netPay)}
                      </td>
                      <td>
                        <StatusBadge status={entry.paymentStatus} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSlipTarget(entry)}
                          >
                            <FileText size={14} strokeWidth={1.5} />
                            View
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => downloadPayslipPDF(entry, currentUser)}
                          >
                            <Download size={14} strokeWidth={1.5} />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Payslips */}
          <div className="mobile-row-list">
            {staffAllSlips.map((entry) => (
              <div key={entry.id} className="mobile-row-item">
                <div className="mobile-row-top">
                  <div>
                    <div style={{ fontWeight: 500, color: '#fff' }}>
                      {formatMonthLabel(entry.month)}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                      {entry.id}
                      {entry.paidOn ? ` · Paid ${formatDate(entry.paidOn)}` : ''}
                    </div>
                  </div>
                  <StatusBadge status={entry.paymentStatus} />
                </div>

                <div className="mobile-row-meta">
                  <div>
                    <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Gross</div>
                    <div className="font-accent tabular-nums" style={{ color: '#fff' }}>
                      {formatINR(entry.grossEarnings)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Net pay</div>
                    <div className="font-accent tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                      {formatINR(entry.netPay)}
                    </div>
                  </div>
                </div>

                <div className="mobile-row-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadPayslipPDF(entry, currentUser)}
                  >
                    <Download size={14} strokeWidth={1.5} />
                    Download PDF
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSlipTarget(entry)}
                  >
                    <FileText size={14} strokeWidth={1.5} />
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <PayslipModal
          entry={slipTarget}
          staff={currentUser}
          onClose={() => setSlipTarget(null)}
        />
      </>
    );
  }

  // ADMIN PAYROLL VIEW
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payroll</h1>
          <p className="page-subtitle">Monthly net pay calculations and payslips</p>
        </div>

        <div className="page-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => syncPayrollMonth(selectedMonth)}
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            Recalculate
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
            <Download size={14} strokeWidth={1.5} />
            Export CSV
          </button>
          {monthEntries.length > 0 && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setConfirmMarkPaid(true)}
            >
              <CheckCircle2 size={14} strokeWidth={1.5} />
              Mark month paid
            </button>
          )}
        </div>
      </div>

      {/* Payroll Totals Band */}
      <section className="section-band" aria-label="Payroll totals">
        <div className="metric-strip">
          <button
            type="button"
            className={`metric-cell metric-interactive ${statusFilter === 'ALL' ? 'metric-active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            <div className="metric-label">Gross payroll</div>
            <div className="metric-value tabular-nums">{formatINR(totals.gross)}</div>
            <div className="metric-sub">{formatMonthLabel(selectedMonth)}</div>
          </button>
          <div className="metric-cell">
            <div className="metric-label">Deductions</div>
            <div className="metric-value tabular-nums" style={{ color: 'var(--ps-red)' }}>
              {formatINR(totals.deductions)}
            </div>
            <div className="metric-sub">PF, TDS, PT, custom &amp; LOP</div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">Net payable</div>
            <div className="metric-value tabular-nums" style={{ color: 'var(--ps-accent)' }}>
              {formatINR(totals.net)}
            </div>
            <div className="metric-sub">{monthEntries.length} slips</div>
          </div>
          <button
            type="button"
            className={`metric-cell metric-interactive ${statusFilter === 'Paid' ? 'metric-active' : ''}`}
            onClick={() =>
              setStatusFilter((s) => (s === 'Paid' ? 'ALL' : 'Paid'))
            }
          >
            <div className="metric-label">Paid slips</div>
            <div className="metric-value tabular-nums">
              {totals.paidCount} / {monthEntries.length}
            </div>
            <div className="metric-sub">Filter settled</div>
          </button>
        </div>
      </section>

      <section className="section-block" style={{ gap: 16 }}>
        <div className="section-head">
          <h2 className="section-title">
            {formatMonthLabel(selectedMonth)} register
          </h2>
          <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--ps-text-muted)' }}>
            {monthEntries.length}
          </span>
        </div>

        {/* Filter Row */}
        <div className="filter-row">
          <div className="filter-control">
            <input
              className="input"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select payroll month"
            />
          </div>

          <select
            className="select filter-control"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as 'ALL' | PayrollEntry['paymentStatus']
              )
            }
            aria-label="Filter by payment status"
          >
            <option value="ALL">All statuses</option>
            <option value="Draft">Draft</option>
            <option value="Processed">Processed</option>
            <option value="Paid">Paid</option>
          </select>

          <div className="filter-search">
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
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
        </div>

        {/* Desktop Payroll Table */}
        <div className="table-wrap desktop-table-only">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Days paid</th>
                <th>Gross + OT/bonus</th>
                <th>Deductions</th>
                <th>Net pay</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {monthEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                  >
                    No entries for {formatMonthLabel(selectedMonth)}. Click Recalculate to generate them.
                  </td>
                </tr>
              ) : (
                monthEntries.map((entry) => {
                  const emp = staffMap.get(entry.staffId);
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {emp?.name ?? entry.staffId}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          {entry.staffId} · {emp?.department}
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        <div>
                          {entry.presentDays + entry.paidLeaveDays} / {entry.workingDays}
                        </div>
                        {entry.lopDays > 0 && (
                          <div style={{ fontSize: 12, color: 'var(--ps-red)' }}>
                            {entry.lopDays} LOP
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 500, color: '#fff' }}>
                          {formatINR(entry.grossEarnings)}
                        </div>
                        {(entry.bonus > 0 || entry.overtimePay > 0) && (
                          <div style={{ fontSize: 12, color: 'var(--ps-green)' }}>
                            +{formatINR(entry.bonus + entry.overtimePay)} OT/Bonus
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums" style={{ color: 'var(--ps-red)', whiteSpace: 'nowrap' }}>
                        −{formatINR(entry.totalDeductions)}
                      </td>
                      <td
                        className="font-accent tabular-nums"
                        style={{ fontWeight: 500, fontSize: 15, color: '#fff', whiteSpace: 'nowrap' }}
                      >
                        {formatINR(entry.netPay)}
                      </td>
                      <td>
                        <StatusBadge status={entry.paymentStatus} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            className="btn-icon"
                            onClick={() => openEditModal(entry)}
                            title="Adjust payroll entry"
                            aria-label="Adjust payroll entry"
                          >
                            <Edit2 size={14} strokeWidth={1.5} />
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 10px' }}
                            onClick={() => setSlipTarget(entry)}
                          >
                            <FileText size={14} strokeWidth={1.5} />
                            Slip
                          </button>
                          {emp && (
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 10px' }}
                              onClick={() => downloadPayslipPDF(entry, emp)}
                              title="Download PDF payslip"
                            >
                              <Download size={14} strokeWidth={1.5} />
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

        {/* Mobile Stacked Payroll List */}
        <div className="mobile-row-list">
          {monthEntries.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--ps-text-muted)' }}>
              No entries for {formatMonthLabel(selectedMonth)}
            </div>
          ) : (
            monthEntries.map((entry) => {
              const emp = staffMap.get(entry.staffId);
              return (
                <div key={entry.id} className="mobile-row-item">
                  <div className="mobile-row-top">
                    <div>
                      <div style={{ fontWeight: 500, color: '#fff' }}>
                        {emp?.name ?? entry.staffId}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                        {entry.staffId} · {emp?.department}
                      </div>
                    </div>
                    <StatusBadge status={entry.paymentStatus} />
                  </div>

                  <div className="mobile-row-meta">
                    <div>
                      <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Gross / Deductions</div>
                      <div className="tabular-nums" style={{ color: '#fff' }}>
                        {formatINR(entry.grossEarnings)} ·{' '}
                        <span style={{ color: 'var(--ps-red)' }}>−{formatINR(entry.totalDeductions)}</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--ps-text-dim)', fontSize: 12 }}>Net pay</div>
                      <div className="font-accent tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                        {formatINR(entry.netPay)}
                      </div>
                    </div>
                  </div>

                  <div className="mobile-row-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditModal(entry)}
                    >
                      <Edit2 size={14} strokeWidth={1.5} />
                      Adjust
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSlipTarget(entry)}
                    >
                      <FileText size={14} strokeWidth={1.5} />
                      Slip
                    </button>
                    {emp && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => downloadPayslipPDF(entry, emp)}
                      >
                        <Download size={14} strokeWidth={1.5} />
                        PDF
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Edit Payroll Adjustment Modal */}
      {editTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                Adjust payroll · {staffMap.get(editTarget.staffId)?.name} (
                {formatMonthLabel(editTarget.month)})
              </h3>
              <button className="btn-icon" onClick={() => setEditTarget(null)} aria-label="Close">
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            <form onSubmit={handleSavePayrollEdit}>
              <div className="modal-body">
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Overtime pay (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={overtimePay}
                      onChange={(e) => setOvertimePay(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Bonus / incentive (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={bonus}
                      onChange={(e) => setBonus(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Custom deduction label</label>
                    <input
                      className="input"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Custom deduction (₹)</label>
                    <input
                      className="input tabular-nums"
                      type="number"
                      min="0"
                      value={customAmt}
                      onChange={(e) => setCustomAmt(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">LOP days override</label>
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
                    <label className="field-label">Payment status</label>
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
                    <label className="field-label">Paid on date</label>
                    <input
                      className="input"
                      type="date"
                      value={paidOn}
                      onChange={(e) => setPaidOn(e.target.value)}
                    />
                  </div>
                )}
                <div className="field-group">
                  <label className="field-label">Payslip note</label>
                  <input
                    className="input"
                    placeholder="Optional note"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                {(() => {
                  const fixedMonthly =
                    editTarget.baseSalary + editTarget.hra + editTarget.allowances;
                  const lopDedPreview =
                    editTarget.workingDays > 0
                      ? Math.round((fixedMonthly / editTarget.workingDays) * lopDays)
                      : 0;
                  const grossPreview = fixedMonthly + overtimePay + bonus;
                  const dedPreview =
                    editTarget.pfDeduction +
                    editTarget.tdsDeduction +
                    editTarget.professionalTax +
                    customAmt +
                    lopDedPreview;
                  const netPreview = Math.max(0, grossPreview - dedPreview);
                  return (
                    <div
                      style={{
                        paddingTop: 12,
                        borderTop: '1px solid var(--ps-hairline)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          Gross{' '}
                        </span>
                        <span className="font-accent tabular-nums" style={{ color: '#fff', fontWeight: 500 }}>
                          {formatINR(grossPreview)}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                          Deductions{' '}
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
                          Net pay{' '}
                        </span>
                        <span
                          className="font-accent tabular-nums"
                          style={{ color: 'var(--ps-accent)', fontSize: 15, fontWeight: 500 }}
                        >
                          {formatINR(netPreview)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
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
                  Save adjustment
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
        title="Mark month paid"
        description={`Set all ${monthEntries.length} payroll slips for ${formatMonthLabel(
          selectedMonth
        )} to Paid.`}
        confirmLabel="Mark month paid"
        danger={false}
        onConfirm={() => {
          markMonthPaid(selectedMonth);
          setConfirmMarkPaid(false);
        }}
        onCancel={() => setConfirmMarkPaid(false)}
      />
    </>
  );
};
