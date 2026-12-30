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
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89pt
  const margin = 44;
  const contentWidth = pageWidth - margin * 2; // 507.28pt
  let y = 44;

  // Clean White A4 Editorial Canvas (no black filled backgrounds)
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Subtle top structural rule
  doc.setFillColor(24, 24, 27);
  doc.rect(margin, y, contentWidth, 2, 'F');
  y += 22;

  // Minimalist Geometric PS Monogram (light outline & accent bar, no black block)
  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(1.2);
  doc.roundedRect(margin, y - 4, 30, 30, 3, 3, 'S');
  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('PS', margin + 15, y + 15, { align: 'center' });

  // Company Header Left
  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Powershift Private Limited', margin + 42, y + 8);

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'No 301, 3rd floor, Prestige eva mall, Brigade Road, Bengaluru, Karnataka, India - 560025',
    margin + 42,
    y + 22
  );
  doc.setTextColor(113, 113, 122);
  doc.text('care@powershift.in  |  powershift.in', margin + 42, y + 34);

  // Document Title & Pay Period Right
  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SALARY PAYSLIP', pageWidth - margin, y + 4, { align: 'right' });

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(formatMonthLabel(entry.month), pageWidth - margin, y + 21, {
    align: 'right',
  });

  doc.setTextColor(113, 113, 122);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${entry.id}  |  ${entry.paymentStatus}`, pageWidth - margin, y + 34, {
    align: 'right',
  });

  y += 50;
  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  // Section 1: Employee & Payment Details (Clean white hairline grid)
  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Employee details', margin, y);
  y += 14;

  const colGap = 28;
  const colHalf = (contentWidth - colGap) / 2;
  const leftLabelX = margin;
  const leftValX = margin + colHalf;
  const rightLabelX = margin + colHalf + colGap;
  const rightValX = pageWidth - margin;

  const metaRows: Array<[string, string, string, string]> = [
    ['Employee name', staff.name, 'Employee ID', staff.id],
    ['Designation', staff.designation, 'Department', staff.department],
    ['Bank account', staff.bankAccount, 'PAN / UAN', `${staff.pan} / ${staff.uan}`],
    ['Work location', staff.location, 'Pay date', entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled'],
  ];

  doc.setLineWidth(0.5);
  metaRows.forEach(([l1, v1, l2, v2], idx) => {
    const rowY = y + idx * 24;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(l1, leftLabelX, rowY);
    doc.text(l2, rightLabelX, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(17, 17, 20);
    doc.text(v1, leftValX, rowY, { align: 'right' });
    doc.text(v2, rightValX, rowY, { align: 'right' });

    doc.setDrawColor(228, 228, 231);
    doc.line(leftLabelX, rowY + 8, leftValX, rowY + 8);
    doc.line(rightLabelX, rowY + 8, rightValX, rowY + 8);
  });

  y += metaRows.length * 24 + 16;

  // Section 2: Attendance Figures (Light subtle neutral strip, crisp dark figures)
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentWidth, 48, 'FD');

  const attStats: Array<[string, string]> = [
    ['Working days', String(entry.workingDays)],
    ['Present & holidays', String(entry.presentDays)],
    ['Paid leave', String(entry.paidLeaveDays)],
    ['LOP days', String(entry.lopDays)],
  ];
  const statW = contentWidth / 4;
  attStats.forEach(([label, val], idx) => {
    const x = margin + statW * idx + 14;
    if (idx > 0) {
      doc.setDrawColor(228, 228, 231);
      doc.line(margin + statW * idx, y + 8, margin + statW * idx, y + 40);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(113, 113, 122);
    doc.text(label, x, y + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(17, 17, 20);
    doc.text(val, x, y + 35);
  });

  y += 72;

  // Section 3: Earnings & Deductions Ledger (Clean two-column white table)
  const earnX = margin;
  const dedX = margin + colHalf + colGap;
  const rowH = 26;

  // Light tinted editorial column headers (zero black boxes)
  doc.setFillColor(244, 244, 245);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.6);
  doc.rect(earnX, y, colHalf, 26, 'FD');
  doc.rect(dedX, y, colHalf, 26, 'FD');

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Earnings', earnX + 10, y + 16);
  doc.text('Amount', earnX + colHalf - 10, y + 16, { align: 'right' });

  doc.text('Deductions', dedX + 10, y + 16);
  doc.text('Amount', dedX + colHalf - 10, y + 16, { align: 'right' });

  const earningsRows: Array<[string, number]> = [
    ['Basic Salary', entry.baseSalary],
    ['House Rent Allowance (HRA)', entry.hra],
    ['Special & Commute Allowances', entry.allowances],
    ['Overtime Pay', entry.overtimePay],
    ['Performance Bonus', entry.bonus],
  ];

  const deductionRows: Array<[string, number]> = [
    ['Provident Fund (EPF)', entry.pfDeduction],
    ['Income Tax (TDS)', entry.tdsDeduction],
    ['Professional Tax', entry.professionalTax],
    [entry.customDeductionLabel || 'Other Deductions', entry.customDeductionAmount],
    [`Loss of Pay (${entry.lopDays}d)`, entry.lopDeduction],
  ];

  const maxRows = Math.max(earningsRows.length, deductionRows.length);
  let rowY = y + 46;

  for (let i = 0; i < maxRows; i++) {
    if (i < earningsRows.length) {
      const [label, amt] = earningsRows[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(63, 63, 70);
      doc.text(label, earnX + 10, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 17, 20);
      doc.text(pdfINR(amt), earnX + colHalf - 10, rowY, { align: 'right' });
    }

    if (i < deductionRows.length) {
      const [label, amt] = deductionRows[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(63, 63, 70);
      doc.text(label, dedX + 10, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 17, 20);
      doc.text(pdfINR(amt), dedX + colHalf - 10, rowY, { align: 'right' });
    }

    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.5);
    doc.line(earnX, rowY + 9, earnX + colHalf, rowY + 9);
    doc.line(dedX, rowY + 9, dedX + colHalf, rowY + 9);
    rowY += rowH;
  }

  // Totals Footer Row
  const totalBoxY = rowY - 6;
  doc.setFillColor(248, 249, 250);
  doc.rect(earnX, totalBoxY, colHalf, 28, 'F');
  doc.rect(dedX, totalBoxY, colHalf, 28, 'F');

  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(0.8);
  doc.line(earnX, totalBoxY, earnX + colHalf, totalBoxY);
  doc.line(dedX, totalBoxY, dedX + colHalf, totalBoxY);

  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.5);
  doc.line(earnX, totalBoxY + 28, earnX + colHalf, totalBoxY + 28);
  doc.line(dedX, totalBoxY + 28, dedX + colHalf, totalBoxY + 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 20);
  doc.text('Gross earnings', earnX + 10, totalBoxY + 18);
  doc.text(pdfINR(entry.grossEarnings), earnX + colHalf - 10, totalBoxY + 18, {
    align: 'right',
  });

  doc.text('Total deductions', dedX + 10, totalBoxY + 18);
  doc.text(pdfINR(entry.totalDeductions), dedX + colHalf - 10, totalBoxY + 18, {
    align: 'right',
  });

  y = totalBoxY + 54;

  // Section 4: Net Payable Salary Summary (Clean neutral light surface, zero black fill)
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.8);
  doc.rect(margin, y, contentWidth, 72, 'FD');

  doc.setFillColor(24, 24, 27);
  doc.rect(margin, y, 3, 72, 'F');

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('NET PAYABLE SALARY', margin + 16, y + 22);

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(numberToIndianWords(entry.netPay), margin + 16, y + 41);

  if (entry.notes) {
    doc.setTextColor(113, 113, 122);
    doc.setFontSize(8);
    doc.text(`Note: ${entry.notes}`, margin + 16, y + 57);
  }

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(pdfINR(entry.netPay), pageWidth - margin - 16, y + 42, { align: 'right' });

  // Pinned Executive A4 Footer
  const footerY = pageHeight - 62;
  doc.setDrawColor(228, 228, 231);
  doc.setLineWidth(0.6);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  doc.setTextColor(113, 113, 122);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'This is a computer-generated salary payslip issued by Powershift Private Limited and requires no physical signature.',
    margin,
    footerY + 16
  );

  doc.setTextColor(161, 161, 170);
  doc.text(
    `Powershift Private Limited · Brigade Road, Bengaluru · ${entry.id}`,
    margin,
    footerY + 30
  );
  doc.text('Page 1 of 1', pageWidth - margin, footerY + 30, { align: 'right' });

  const safeName = staff.name.replace(/[^a-z0-9]+/gi, '_');
  doc.save(`Powershift_Payslip_${staff.id}_${safeName}_${entry.month}.pdf`);
}
