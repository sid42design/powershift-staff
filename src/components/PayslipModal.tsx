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
    { label: 'Performance / Campaign Bonus', amount: entry.bonus },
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
            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 2 }}>
              {staff.name} ({staff.id}) · {entry.paymentStatus}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={15} strokeWidth={1.6} />
              Print
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => downloadPayslipPDF(entry, staff)}
            >
              <Download size={15} strokeWidth={1.6} />
              Download PDF
            </button>
            <button className="btn-icon" onClick={onClose} aria-label="Close">
              <X size={16} strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ backgroundColor: '#050505', padding: 24 }}>
          {/* Full Dark Mode On-Screen Slip (prints black-on-white via @media print) */}
          <div
            className="payslip-paper"
            style={{
              backgroundColor: '#0b0b0b',
              color: '#e1e1e1',
              borderRadius: 10,
              overflow: 'hidden',
              border: '1px solid var(--ps-hairline)',
            }}
          >
            {/* Brand Header */}
            <div
              className="payslip-print-header"
              style={{
                backgroundColor: '#050505',
                borderTop: '3px solid #bce13a',
                borderBottom: '1px solid var(--ps-hairline)',
                padding: '20px 24px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <PowershiftLogo height={22} variant="dark-ui" accentMark={true} />
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#ffffff',
                    marginTop: 10,
                  }}
                >
                  Powershift Private Limited
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)', marginTop: 2 }}>
                  No 301, 3rd floor, Prestige eva mall, Brigade Road, Bengaluru, Karnataka, India – 560025
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ps-text-dim)', marginTop: 2 }}>
                  care@powershift.in · powershift.in
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div
                  className="font-accent payslip-print-accent"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#bce13a',
                  }}
                >
                  Salary Payslip
                </div>
                <div
                  className="font-accent"
                  style={{ fontSize: 20, fontWeight: 600, color: '#ffffff', marginTop: 2 }}
                >
                  {formatMonthLabel(entry.month)}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                  {entry.id} · {entry.paymentStatus}
                </div>
              </div>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Employee Metadata Grid (hairline-bounded, no box) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '10px 28px',
                  paddingBottom: 16,
                  borderBottom: '1px solid var(--ps-hairline)',
                  fontSize: 12.5,
                }}
              >
                {[
                  ['Employee name', staff.name],
                  ['Employee ID', staff.id],
                  ['Designation', staff.designation],
                  ['Department', staff.department],
                  ['Bank account', staff.bankAccount],
                  ['PAN / UAN', `${staff.pan} / ${staff.uan}`],
                  ['Work location', staff.location],
                  ['Paid on', entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled'],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
                  >
                    <span style={{ color: 'var(--ps-text-muted)' }}>{label}</span>
                    <strong className="tabular-nums" style={{ color: '#ffffff', fontWeight: 600 }}>
                      {val}
                    </strong>
                  </div>
                ))}
              </div>

              {/* Attendance Figures Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                  gap: 12,
                  paddingBottom: 16,
                  borderBottom: '1px solid var(--ps-hairline)',
                }}
              >
                {[
                  ['Working days', entry.workingDays],
                  ['Present & holidays', entry.presentDays],
                  ['Paid leave', entry.paidLeaveDays],
                  ['LOP days', entry.lopDays],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)}>
                    <div style={{ fontSize: 11.5, color: 'var(--ps-text-muted)' }}>
                      {lbl}
                    </div>
                    <div
                      className="font-accent tabular-nums"
                      style={{ fontSize: 17, fontWeight: 600, color: '#ffffff', marginTop: 2 }}
                    >
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Earnings & Deductions Columns */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 28,
                }}
              >
                <div>
                  <div
                    className="font-accent"
                    style={{
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--ps-border)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--ps-accent)',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>Earnings</span>
                    <span>Amount</span>
                  </div>
                  {earnings.map((row) => (
                    <div
                      key={row.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 0',
                        borderBottom: '1px solid var(--ps-hairline)',
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ color: 'var(--ps-text-muted)' }}>{row.label}</span>
                      <span className="tabular-nums" style={{ color: '#ffffff', fontWeight: 500 }}>
                        {formatINR(row.amount)}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      paddingTop: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#ffffff',
                    }}
                  >
                    <span>Gross earnings</span>
                    <span className="tabular-nums">{formatINR(entry.grossEarnings)}</span>
                  </div>
                </div>

                <div>
                  <div
                    className="font-accent"
                    style={{
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--ps-border)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--ps-red)',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>Deductions</span>
                    <span>Amount</span>
                  </div>
                  {deductions.map((row) => (
                    <div
                      key={row.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 0',
                        borderBottom: '1px solid var(--ps-hairline)',
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ color: 'var(--ps-text-muted)' }}>{row.label}</span>
                      <span className="tabular-nums" style={{ color: '#ffffff', fontWeight: 500 }}>
                        {formatINR(row.amount)}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      paddingTop: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#ffffff',
                    }}
                  >
                    <span>Total deductions</span>
                    <span className="tabular-nums">
                      {formatINR(entry.totalDeductions)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Pay Summary Band */}
              <div
                style={{
                  borderTop: '1px solid var(--ps-border)',
                  borderBottom: '1px solid var(--ps-border)',
                  padding: '16px 0',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div
                    className="font-accent"
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--ps-text-muted)',
                    }}
                  >
                    Net payable salary
                  </div>
                  <div style={{ fontSize: 12.5, color: '#ffffff', marginTop: 4 }}>
                    {numberToIndianWords(entry.netPay)}
                  </div>
                  {entry.notes && (
                    <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 4 }}>
                      {entry.notes}
                    </div>
                  )}
                </div>
                <div
                  className="font-accent tabular-nums payslip-print-accent"
                  style={{
                    fontSize: 28,
                    fontWeight: 600,
                    color: '#bce13a',
                  }}
                >
                  {formatINR(entry.netPay)}
                </div>
              </div>

              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--ps-text-dim)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span>
                  Computer-generated salary slip issued by Powershift Private Limited
                </span>
                <span>Made for motor community</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
