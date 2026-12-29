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
    { label: `Loss of Pay (${entry.lopDays} day${entry.lopDays === 1 ? '' : 's'})`, amount: entry.lopDeduction },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card wide">
        <div className="modal-header no-print">
          <div>
            <h3 className="modal-title">
              Salary Payslip — {formatMonthLabel(entry.month)}
            </h3>
            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 2 }}>
              {staff.name} ({staff.id}) • Print-ready &amp; PDF export
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={15} />
              Print Slip
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => downloadPayslipPDF(entry, staff)}
            >
              <Download size={15} />
              Download PDF
            </button>
            <button className="btn-icon" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ backgroundColor: '#0e0e0e' }}>
          {/* Clean Print-Ready A4 Paper View */}
          <div
            className="payslip-paper"
            style={{
              backgroundColor: '#ffffff',
              color: '#111827',
              borderRadius: 10,
              overflow: 'hidden',
              border: '1px solid #2e2e2e',
            }}
          >
            {/* Brand Header */}
            <div
              style={{
                backgroundColor: '#111111',
                color: '#ffffff',
                borderTop: '4px solid #bce13a',
                padding: '22px 26px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <PowershiftLogo height={24} variant="dark-ui" accentMark={true} />
                <div
                  style={{
                    fontSize: 12,
                    color: '#a1a1aa',
                    marginTop: 8,
                  }}
                >
                  Powershift Private Limited
                </div>
                <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 2 }}>
                  No 301, 3rd floor, Prestige eva mall, Brigade Road, Bengaluru, Karnataka, India – 560025
                </div>
                <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 2 }}>
                  care@powershift.in • powershift.in
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div
                  className="font-accent"
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#bce13a',
                    letterSpacing: '0.1em',
                  }}
                >
                  SALARY PAYSLIP
                </div>
                <div
                  className="font-accent"
                  style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}
                >
                  {formatMonthLabel(entry.month)}
                </div>
                <div style={{ fontSize: 11.5, color: '#a1a1aa', marginTop: 3 }}>
                  Slip ID: {entry.id} • Status: {entry.paymentStatus}
                </div>
              </div>
            </div>

            <div style={{ padding: '22px 26px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Employee Details */}
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '14px 18px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '10px 24px',
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Employee Name</span>
                  <strong style={{ color: '#0f172a' }}>{staff.name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Employee ID</span>
                  <strong className="tabular-nums" style={{ color: '#0f172a' }}>
                    {staff.id}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Designation</span>
                  <strong style={{ color: '#0f172a' }}>{staff.designation}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Department</span>
                  <strong style={{ color: '#0f172a' }}>{staff.department}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Bank Account</span>
                  <strong className="tabular-nums" style={{ color: '#0f172a' }}>
                    {staff.bankAccount}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>PAN / UAN</span>
                  <strong className="tabular-nums" style={{ color: '#0f172a' }}>
                    {staff.pan} / {staff.uan}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Work Location</span>
                  <strong style={{ color: '#0f172a' }}>{staff.location}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: '#64748b' }}>Paid On</span>
                  <strong style={{ color: '#0f172a' }}>
                    {entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled'}
                  </strong>
                </div>
              </div>

              {/* Attendance Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 10,
                  backgroundColor: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                }}
              >
                {[
                  ['Working Days', entry.workingDays],
                  ['Present & Holidays', entry.presentDays],
                  ['Paid Leave', entry.paidLeaveDays],
                  ['LOP Days', entry.lopDays],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)}>
                    <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                      {lbl}
                    </div>
                    <div
                      className="font-accent tabular-nums"
                      style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}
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
                  gap: 14,
                }}
              >
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                  <div
                    className="font-accent"
                    style={{
                      backgroundColor: '#141414',
                      color: '#bce13a',
                      padding: '9px 14px',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>EARNINGS</span>
                    <span>AMOUNT</span>
                  </div>
                  <div style={{ padding: '6px 14px' }}>
                    {earnings.map((row) => (
                      <div
                        key={row.label}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '7px 0',
                          borderBottom: '1px solid #f1f5f9',
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ color: '#334155' }}>{row.label}</span>
                        <strong className="tabular-nums" style={{ color: '#0f172a' }}>
                          {formatINR(row.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      backgroundColor: '#f8fafc',
                      borderTop: '1px solid #e2e8f0',
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    <span>Gross Earnings</span>
                    <span className="tabular-nums">{formatINR(entry.grossEarnings)}</span>
                  </div>
                </div>

                <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                  <div
                    className="font-accent"
                    style={{
                      backgroundColor: '#141414',
                      color: '#bce13a',
                      padding: '9px 14px',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>DEDUCTIONS</span>
                    <span>AMOUNT</span>
                  </div>
                  <div style={{ padding: '6px 14px' }}>
                    {deductions.map((row) => (
                      <div
                        key={row.label}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '7px 0',
                          borderBottom: '1px solid #f1f5f9',
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ color: '#334155' }}>{row.label}</span>
                        <strong className="tabular-nums" style={{ color: '#0f172a' }}>
                          {formatINR(row.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      backgroundColor: '#f8fafc',
                      borderTop: '1px solid #e2e8f0',
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    <span>Total Deductions</span>
                    <span className="tabular-nums">
                      {formatINR(entry.totalDeductions)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Pay Highlight */}
              <div
                style={{
                  backgroundColor: '#111111',
                  color: '#ffffff',
                  borderLeft: '6px solid #bce13a',
                  borderRadius: 8,
                  padding: '16px 20px',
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
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#a1a1aa',
                      letterSpacing: '0.06em',
                    }}
                  >
                    NET PAYABLE AMOUNT
                  </div>
                  <div style={{ fontSize: 12.5, color: '#e4e4e7', marginTop: 4 }}>
                    {numberToIndianWords(entry.netPay)}
                  </div>
                  {entry.notes && (
                    <div style={{ fontSize: 11.5, color: '#a1a1aa', marginTop: 4 }}>
                      Note: {entry.notes}
                    </div>
                  )}
                </div>
                <div
                  className="font-accent tabular-nums"
                  style={{
                    fontSize: 26,
                    fontWeight: 700,
                    color: '#bce13a',
                  }}
                >
                  {formatINR(entry.netPay)}
                </div>
              </div>

              <div
                style={{
                  fontSize: 11,
                  color: '#64748b',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 12,
                }}
              >
                <span>
                  Computer-generated salary slip issued by Powershift Operations.
                </span>
                <span>Made for motor community • Powershift India</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
