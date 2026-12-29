import { jsPDF } from 'jspdf';
import type { PayrollEntry, StaffMember } from '../types';
import { formatDate, formatMonthLabel, numberToIndianWords } from './format';

function pdfINR(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `INR ${formatted}`;
}

export function downloadPayslipPDF(entry: PayrollEntry, staff: StaffMember): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 40;

  // Top Brand Banner (Dark Powershift header)
  doc.setFillColor(18, 18, 18);
  doc.roundedRect(margin, y, contentWidth, 72, 6, 6, 'F');

  // Lime accent bar along top edge of banner
  doc.setFillColor(188, 225, 58);
  doc.rect(margin, y, contentWidth, 4, 'F');

  // PS Monogram Box
  doc.setFillColor(188, 225, 58);
  doc.roundedRect(margin + 18, y + 18, 36, 36, 4, 4, 'F');
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('PS', margin + 36, y + 41, { align: 'center' });

  // Company Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('POWERSHIFT', margin + 66, y + 34);

  doc.setTextColor(175, 175, 175);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Powershift Private Limited', margin + 66, y + 47);
  doc.setFontSize(7.5);
  doc.text('No 301, 3rd floor, Prestige eva mall, Brigade Road, Bengaluru, Karnataka, India - 560025', margin + 66, y + 58);
  doc.text('care@powershift.in  •  powershift.in', margin + 66, y + 68);

  // Payslip Title Right
  doc.setTextColor(188, 225, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SALARY PAYSLIP', pageWidth - margin - 18, y + 31, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(formatMonthLabel(entry.month).toUpperCase(), pageWidth - margin - 18, y + 48, {
    align: 'right',
  });
  doc.setTextColor(175, 175, 175);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Status: ${entry.paymentStatus}`, pageWidth - margin - 18, y + 61, {
    align: 'right',
  });

  y += 92;

  // Employee Details Box
  doc.setDrawColor(218, 220, 224);
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(margin, y, contentWidth, 94, 4, 4, 'FD');

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('EMPLOYEE DETAILS', margin + 14, y + 18);

  const leftColX = margin + 14;
  const leftValX = margin + 106;
  const rightColX = margin + contentWidth / 2 + 12;
  const rightValX = margin + contentWidth / 2 + 106;

  const empLeft: Array<[string, string]> = [
    ['Employee Name', staff.name],
    ['Employee ID', staff.id],
    ['Designation', staff.designation],
    ['Department', staff.department],
  ];
  const empRight: Array<[string, string]> = [
    ['Location', staff.location],
    ['Bank Account', staff.bankAccount],
    ['PAN / UAN', `${staff.pan} / ${staff.uan}`],
    ['Pay Date', entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled Cycle'],
  ];

  let rowY = y + 36;
  for (let i = 0; i < empLeft.length; i++) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 105, 112);
    doc.text(empLeft[i][0], leftColX, rowY);
    doc.text(empRight[i][0], rightColX, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text(empLeft[i][1], leftValX, rowY);
    doc.text(empRight[i][1], rightValX, rowY);
    rowY += 15;
  }

  y += 110;

  // Attendance Summary Strip
  doc.setFillColor(242, 244, 247);
  doc.setDrawColor(218, 220, 224);
  doc.roundedRect(margin, y, contentWidth, 44, 4, 4, 'FD');

  const attStats = [
    ['Working Days', String(entry.workingDays)],
    ['Present / Holiday', String(entry.presentDays)],
    ['Paid Leave', String(entry.paidLeaveDays)],
    ['LOP Days', String(entry.lopDays)],
  ];
  const colW = contentWidth / 4;
  attStats.forEach(([label, val], idx) => {
    const cx = margin + colW * idx + 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 105, 112);
    doc.text(label, cx, y + 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(17, 17, 17);
    doc.text(val, cx, y + 32);
  });

  y += 62;

  // Earnings & Deductions Two-Column Table
  const halfW = (contentWidth - 14) / 2;
  const earnX = margin;
  const dedX = margin + halfW + 14;

  // Table Headers
  doc.setFillColor(24, 24, 24);
  doc.roundedRect(earnX, y, halfW, 24, 3, 3, 'F');
  doc.roundedRect(dedX, y, halfW, 24, 3, 3, 'F');

  doc.setTextColor(188, 225, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('EARNINGS', earnX + 12, y + 15);
  doc.text('AMOUNT', earnX + halfW - 12, y + 15, { align: 'right' });

  doc.text('DEDUCTIONS', dedX + 12, y + 15);
  doc.text('AMOUNT', dedX + halfW - 12, y + 15, { align: 'right' });

  const earningsRows: Array<[string, number]> = [
    ['Basic Salary', entry.baseSalary],
    ['House Rent Allowance (HRA)', entry.hra],
    ['Special & Commute Allowances', entry.allowances],
    ['Overtime Pay', entry.overtimePay],
    ['Performance / Campaign Bonus', entry.bonus],
  ];

  const deductionRows: Array<[string, number]> = [
    ['Provident Fund (EPF)', entry.pfDeduction],
    ['Income Tax (TDS)', entry.tdsDeduction],
    ['Professional Tax', entry.professionalTax],
    [entry.customDeductionLabel || 'Other Deductions', entry.customDeductionAmount],
    ['Loss of Pay (LOP)', entry.lopDeduction],
  ];

  const maxRows = Math.max(earningsRows.length, deductionRows.length);
  const tableBodyH = maxRows * 24 + 34;

  doc.setDrawColor(218, 220, 224);
  doc.rect(earnX, y + 24, halfW, tableBodyH);
  doc.rect(dedX, y + 24, halfW, tableBodyH);

  let ty = y + 44;
  for (let i = 0; i < maxRows; i++) {
    if (i < earningsRows.length) {
      const [label, amt] = earningsRows[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(55, 60, 68);
      doc.text(label, earnX + 12, ty);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 17, 17);
      doc.text(pdfINR(amt), earnX + halfW - 12, ty, { align: 'right' });
    }
    if (i < deductionRows.length) {
      const [label, amt] = deductionRows[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(55, 60, 68);
      doc.text(label, dedX + 12, ty);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 17, 17);
      doc.text(pdfINR(amt), dedX + halfW - 12, ty, { align: 'right' });
    }
    if (i < maxRows - 1) {
      doc.setDrawColor(238, 240, 243);
      doc.line(earnX + 8, ty + 8, earnX + halfW - 8, ty + 8);
      doc.line(dedX + 8, ty + 8, dedX + halfW - 8, ty + 8);
    }
    ty += 24;
  }

  // Totals row
  const totalRowY = y + 24 + tableBodyH - 26;
  doc.setFillColor(246, 247, 249);
  doc.rect(earnX + 1, totalRowY, halfW - 2, 25, 'F');
  doc.rect(dedX + 1, totalRowY, halfW - 2, 25, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  doc.text('Gross Earnings', earnX + 12, totalRowY + 16);
  doc.text(pdfINR(entry.grossEarnings), earnX + halfW - 12, totalRowY + 16, {
    align: 'right',
  });

  doc.text('Total Deductions', dedX + 12, totalRowY + 16);
  doc.text(pdfINR(entry.totalDeductions), dedX + halfW - 12, totalRowY + 16, {
    align: 'right',
  });

  y += 24 + tableBodyH + 22;

  // Net Pay Highlight Box
  doc.setFillColor(18, 18, 18);
  doc.roundedRect(margin, y, contentWidth, 68, 5, 5, 'F');
  doc.setFillColor(188, 225, 58);
  doc.rect(margin, y, 6, 68, 'F');

  doc.setTextColor(180, 185, 192);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('NET PAYABLE SALARY', margin + 20, y + 22);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`In words: ${numberToIndianWords(entry.netPay)}`, margin + 20, y + 42);

  if (entry.notes) {
    doc.setTextColor(160, 165, 172);
    doc.setFontSize(8);
    doc.text(`Note: ${entry.notes}`, margin + 20, y + 56);
  }

  doc.setTextColor(188, 225, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(pdfINR(entry.netPay), pageWidth - margin - 18, y + 41, { align: 'right' });

  y += 96;

  // Footer
  doc.setDrawColor(225, 227, 230);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setTextColor(120, 125, 132);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'This is a computer-generated salary payslip issued by Powershift Operations and does not require a physical signature.',
    margin,
    y + 18
  );
  doc.text(`Slip ID: ${entry.id}`, pageWidth - margin, y + 18, { align: 'right' });

  const safeName = staff.name.replace(/[^a-z0-9]+/gi, '_');
  doc.save(`Powershift_Payslip_${staff.id}_${safeName}_${entry.month}.pdf`);
}
