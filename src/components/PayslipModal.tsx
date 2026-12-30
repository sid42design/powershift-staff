import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { PayrollEntry, StaffMember } from '../types';
import {
  formatDate,
  formatINR,
  formatMonthLabel,
  numberToIndianWords,
} from '../utils/format';
import { downloadPayslipPDF } from '../utils/payslipPdf';
import { PowershiftLogo } from './PowershiftLogo';

interface PayslipModalProps {
  entry: PayrollEntry | null;
  staff: StaffMember | null;
  onClose: () => void;
}

function formatPlainDigits(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  entry,
  staff,
  onClose,
}) => {
  if (!entry || !staff) return null;

  const earnings = [
    { label: 'Basic Salary', amount: entry.baseSalary },
    { label: 'House Rent Allowance (HRA)', amount: entry.hra },
    { label: 'Special & Commute Allowances', amount: entry.allowances },
    { label: 'Overtime Pay', amount: entry.overtimePay },
    { label: 'Performance Bonus', amount: entry.bonus },
  ];

  const deductions = [
    { label: 'Provident Fund (EPF)', amount: entry.pfDeduction },
    { label: 'Income Tax (TDS)', amount: entry.tdsDeduction },
    { label: 'Professional Tax', amount: entry.professionalTax },
    {
      label: entry.customDeductionLabel || 'Other Deductions',
      amount: entry.customDeductionAmount,
    },
    {
      label: `Loss of Pay (${entry.lopDays} day${entry.lopDays === 1 ? '' : 's'})`,
      amount: entry.lopDeduction,
    },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card wide">
        <div className="modal-header no-print">
          <div>
            <h3 className="modal-title">
              Payslip · {formatMonthLabel(entry.month)}
            </h3>
            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 4 }}>
              {staff.name} ({staff.id}) · {entry.paymentStatus}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={16} strokeWidth={1.5} />
              Print
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => downloadPayslipPDF(entry, staff)}
            >
              <Download size={16} strokeWidth={1.5} />
              Download PDF
            </button>
            <button className="btn-icon" onClick={onClose} aria-label="Close">
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="modal-body payslip-modal-frame">
          {/* Pure White A4 Document Preview — matches downloaded PDF 1:1 */}
          <div className="payslip-paper">
            <div className="payslip-top-rule" aria-hidden="true" />

            {/* Brand & Pay Period Header */}
            <div className="payslip-paper-header">
              <div style={{ maxWidth: 360 }}>
                <PowershiftLogo height={22} variant="light-paper" accentMark={false} />
                <div className="payslip-company-name">
                  Powershift Private Limited
                </div>
                <div className="payslip-company-addr">
                  No 301, 3rd floor, Prestige eva mall, Brigade Road
                  <br />
                  Bengaluru, Karnataka, India – 560025
                </div>
                <div className="payslip-company-contact">
                  care@powershift.in · powershift.in
                </div>
              </div>

              <div className="payslip-period-col">
                <div className="payslip-doc-kicker">SALARY PAYSLIP</div>
                <div className="payslip-doc-month">
                  {formatMonthLabel(entry.month)}
                </div>
                <div className="payslip-doc-badge tabular-nums">
                  {entry.id} · {entry.paymentStatus}
                </div>
              </div>
            </div>

            {/* Section 1: Employee Details */}
            <div>
              <div className="payslip-section-label">Employee details</div>
              <div className="payslip-paper-meta-grid">
                {[
                  ['Employee name', staff.name],
                  ['Employee ID', staff.id],
                  ['Designation', staff.designation],
                  ['Department', staff.department],
                  ['Bank account', staff.bankAccount],
                  ['PAN / UAN', `${staff.pan} / ${staff.uan}`],
                  ['Work location', staff.location],
                  ['Pay date', entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled'],
                ].map(([label, val]) => (
                  <div key={label} className="payslip-meta-row">
                    <span className="payslip-meta-key">{label}</span>
                    <span className="payslip-meta-val tabular-nums">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2: Attendance Figures Strip */}
            <div className="payslip-att-strip">
              {[
                ['Working days', entry.workingDays],
                ['Present & holidays', entry.presentDays],
                ['Paid leave', entry.paidLeaveDays],
                ['LOP days', entry.lopDays],
              ].map(([lbl, val]) => (
                <div key={String(lbl)} className="payslip-att-cell">
                  <div className="payslip-att-label">{lbl}</div>
                  <div className="payslip-att-value tabular-nums">{val}</div>
                </div>
              ))}
            </div>

            {/* Section 3: Earnings & Deductions Two-Column Ledger */}
            <div className="payslip-ledger-grid">
              <div className="payslip-ledger-col">
                <div className="payslip-ledger-head">
                  <span>Earnings</span>
                  <span>Amount</span>
                </div>
                {earnings.map((row) => (
                  <div key={row.label} className="payslip-ledger-row">
                    <span className="payslip-ledger-key">{row.label}</span>
                    <span className="payslip-ledger-val tabular-nums">
                      {formatINR(row.amount)}
                    </span>
                  </div>
                ))}
                <div className="payslip-ledger-total">
                  <span>Gross earnings</span>
                  <span className="tabular-nums">{formatINR(entry.grossEarnings)}</span>
                </div>
              </div>

              <div className="payslip-ledger-col">
                <div className="payslip-ledger-head">
                  <span>Deductions</span>
                  <span>Amount</span>
                </div>
                {deductions.map((row) => (
                  <div key={row.label} className="payslip-ledger-row">
                    <span className="payslip-ledger-key">{row.label}</span>
                    <span className="payslip-ledger-val tabular-nums">
                      {formatINR(row.amount)}
                    </span>
                  </div>
                ))}
                <div className="payslip-ledger-total">
                  <span>Total deductions</span>
                  <span className="tabular-nums">{formatINR(entry.totalDeductions)}</span>
                </div>
              </div>
            </div>

            {/* Section 4: Net Payable Salary Summary Card */}
            <div className="payslip-net-box">
              <div>
                <div className="payslip-net-kicker">NET PAYABLE SALARY</div>
                <div className="payslip-net-words">
                  {numberToIndianWords(entry.netPay)}
                </div>
                <div className="payslip-net-sub">
                  Bank transfer · {staff.bankAccount}
                </div>
                {entry.notes && (
                  <div className="payslip-net-sub" style={{ marginTop: 4 }}>
                    Note: {entry.notes}
                  </div>
                )}
              </div>
              <div className="payslip-net-right">
                <div className="payslip-net-amount tabular-nums">
                  {formatINR(entry.netPay)}
                </div>
                <div className="payslip-net-formula tabular-nums">
                  Gross {formatPlainDigits(entry.grossEarnings)} − Deductions{' '}
                  {formatPlainDigits(entry.totalDeductions)}
                </div>
              </div>
            </div>

            {/* Section 5: Verification Strip */}
            <div className="payslip-verify-strip">
              <div>
                <div className="payslip-verify-label">Issued by</div>
                <div className="payslip-verify-val">
                  Powershift Private Limited Payroll
                </div>
              </div>
              <div>
                <div className="payslip-verify-label">Settlement status</div>
                <div className="payslip-verify-val">{entry.paymentStatus}</div>
              </div>
              <div>
                <div className="payslip-verify-label">Reference ID</div>
                <div className="payslip-verify-val tabular-nums">{entry.id}</div>
              </div>
            </div>

            {/* Executive A4 Document Footer */}
            <div className="payslip-paper-footer">
              <div>
                This is a computer-generated salary payslip issued by Powershift
                Private Limited and requires no physical signature.
              </div>
              <div className="payslip-paper-footer-bottom tabular-nums">
                <span>
                  Powershift Private Limited · No 301, 3rd floor, Prestige eva mall,
                  Brigade Road, Bengaluru · {entry.id}
                </span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
