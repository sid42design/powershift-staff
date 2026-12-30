import { jsPDF } from 'jspdf';
import psBlackLogoUrl from '../assets/ps-black.png';
import type { PayrollEntry, StaffMember } from '../types';
import { formatDate, formatMonthLabel, numberToIndianWords } from './format';

let cachedBlackLogoPng: string | null = null;
let blackLogoPromise: Promise<string | null> | null = null;

function loadBlackLogoPng(): Promise<string | null> {
  if (cachedBlackLogoPng) return Promise.resolve(cachedBlackLogoPng);
  if (blackLogoPromise) return blackLogoPromise;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  blackLogoPromise = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || 300;
        const h = img.naturalHeight || 67;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        cachedBlackLogoPng = canvas.toDataURL('image/png');
        resolve(cachedBlackLogoPng);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = psBlackLogoUrl;
  }).finally(() => {
    blackLogoPromise = null;
  });

  return blackLogoPromise;
}

if (typeof window !== 'undefined') {
  void loadBlackLogoPng();
}

function formatIndianDigits(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/**
 * Draws the geometric Indian Rupee symbol (₹) sized proportionally to the active Helvetica font.
 * Standard built-in PDF WinAnsi fonts omit U+20B9, so vector strokes preserve consistent visual match.
 */
function drawRupeeGlyph(
  doc: jsPDF,
  x: number,
  baselineY: number,
  fontSize: number,
  bold: boolean,
  color: [number, number, number]
): void {
  const capH = fontSize * 0.71;
  const topY = baselineY - capH;
  const w = fontSize * 0.48;
  const strokeW = bold ? fontSize * 0.088 : fontSize * 0.068;

  doc.saveGraphicsState();
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(strokeW);
  doc.setLineCap('butt');
  doc.setLineJoin('round');

  // Top bar
  const bar1Y = topY + strokeW * 0.45;
  doc.line(x, bar1Y, x + w, bar1Y);

  // Middle bar
  const bar2Y = topY + capH * 0.34;
  doc.line(x, bar2Y, x + w * 0.96, bar2Y);

  // Upper curve + diagonal leg
  const curvePeakX = x + w * 0.72;
  const neckY = topY + capH * 0.6;

  doc.moveTo(x + w * 0.22, bar1Y);
  doc.curveTo(curvePeakX, bar1Y, curvePeakX, neckY, x + w * 0.16, neckY);
  doc.lineTo(x + w * 0.1, neckY);
  doc.lineTo(x + w * 0.68, baselineY);
  doc.stroke();
  doc.restoreGraphicsState();
}

function drawAlignedINR(
  doc: jsPDF,
  amount: number,
  rightX: number,
  baselineY: number,
  fontSize: number,
  bold: boolean,
  color: [number, number, number] = [17, 17, 20]
): void {
  const numStr = formatIndianDigits(amount);
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(color[0], color[1], color[2]);
  doc.text(numStr, rightX, baselineY, { align: 'right' });

  const numW = doc.getTextWidth(numStr);
  const glyphW = fontSize * 0.48;
  const gap = fontSize * 0.13;
  const glyphX = rightX - numW - gap - glyphW;
  drawRupeeGlyph(doc, glyphX, baselineY, fontSize, bold, color);
}

export async function downloadPayslipPDF(
  entry: PayrollEntry,
  staff: StaffMember
): Promise<void> {
  const logoPng = cachedBlackLogoPng ?? (await loadBlackLogoPng());

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89pt
  const margin = 44;
  const contentWidth = pageWidth - margin * 2; // 507.28pt
  let y = 40;

  // Clean Pure White A4 Document Sheet (zero dark backgrounds)
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top structural rule
  doc.setFillColor(24, 24, 27);
  doc.rect(margin, y, contentWidth, 2.5, 'F');
  y += 20;

  // Left: Official Black Powershift Logo (300:67 ratio, flush left with ink) + Legal Entity Details
  if (logoPng) {
    doc.addImage(logoPng, 'PNG', margin - 6.7, y - 5, 134, 30, 'ps-black-logo', 'FAST');
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(17, 17, 20);
    doc.text('POWERSHIFT', margin, y + 14);
  }

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Powershift Private Limited', margin, y + 36);

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'No 301, 3rd floor, Prestige eva mall, Brigade Road',
    margin,
    y + 49
  );
  doc.text(
    'Bengaluru, Karnataka, India - 560025',
    margin,
    y + 61
  );
  doc.setTextColor(113, 113, 122);
  doc.text('care@powershift.in  ·  powershift.in', margin, y + 74);

  // Right: Document Classification & Pay Period
  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SALARY PAYSLIP', pageWidth - margin, y + 8, { align: 'right' });

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.text(formatMonthLabel(entry.month), pageWidth - margin, y + 28, {
    align: 'right',
  });

  // Subtle status badge on white
  const metaText = `${entry.id}  ·  ${entry.paymentStatus}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const badgeW = doc.getTextWidth(metaText) + 14;
  const badgeX = pageWidth - margin - badgeW;
  const badgeY = y + 38;
  doc.setFillColor(244, 244, 245);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.5);
  doc.roundedRect(badgeX, badgeY, badgeW, 17, 3, 3, 'FD');
  doc.setTextColor(39, 39, 42);
  doc.text(metaText, pageWidth - margin - 7, badgeY + 11.5, { align: 'right' });

  y += 90;
  doc.setDrawColor(24, 24, 27);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  // Section 1: Employee Details
  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Employee details', margin, y);
  y += 15;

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
    [
      'Work location',
      staff.location,
      'Pay date',
      entry.paidOn ? formatDate(entry.paidOn) : 'Scheduled',
    ],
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

  y += metaRows.length * 24 + 14;

  // Section 2: Attendance Figures Strip
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentWidth, 50, 'FD');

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
      doc.line(margin + statW * idx, y + 9, margin + statW * idx, y + 41);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(113, 113, 122);
    doc.text(label, x, y + 18);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(17, 17, 20);
    doc.text(val, x, y + 37);
  });

  y += 72;

  // Section 3: Earnings & Deductions Ledger
  const earnX = margin;
  const dedX = margin + colHalf + colGap;
  const rowH = 26;

  doc.setFillColor(244, 244, 245);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.6);
  doc.rect(earnX, y, colHalf, 26, 'FD');
  doc.rect(dedX, y, colHalf, 26, 'FD');

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Earnings', earnX + 10, y + 16.5);
  doc.text('Amount', earnX + colHalf - 10, y + 16.5, { align: 'right' });

  doc.text('Deductions', dedX + 10, y + 16.5);
  doc.text('Amount', dedX + colHalf - 10, y + 16.5, { align: 'right' });

  const earningsRows: Array<[string, number]> = [
    ['Basic Salary', entry.baseSalary],
    ['House Rent Allowance (HRA)', entry.hra],
    ['Special & Commute Allowances', entry.allowances],
    ['Overtime Pay', entry.overtimePay],
    ['Performance Bonus', entry.bonus],
  ];

  const lopLabel = `Loss of Pay (${entry.lopDays} day${entry.lopDays === 1 ? '' : 's'})`;
  const deductionRows: Array<[string, number]> = [
    ['Provident Fund (EPF)', entry.pfDeduction],
    ['Income Tax (TDS)', entry.tdsDeduction],
    ['Professional Tax', entry.professionalTax],
    [entry.customDeductionLabel || 'Other Deductions', entry.customDeductionAmount],
    [lopLabel, entry.lopDeduction],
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
      drawAlignedINR(doc, amt, earnX + colHalf - 10, rowY, 9, true, [17, 17, 20]);
    }

    if (i < deductionRows.length) {
      const [label, amt] = deductionRows[i];
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(63, 63, 70);
      doc.text(label, dedX + 10, rowY);
      drawAlignedINR(doc, amt, dedX + colHalf - 10, rowY, 9, true, [17, 17, 20]);
    }

    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.5);
    doc.line(earnX, rowY + 9, earnX + colHalf, rowY + 9);
    doc.line(dedX, rowY + 9, dedX + colHalf, rowY + 9);
    rowY += rowH;
  }

  // Ledger Totals Row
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
  drawAlignedINR(
    doc,
    entry.grossEarnings,
    earnX + colHalf - 10,
    totalBoxY + 18,
    9.5,
    true,
    [17, 17, 20]
  );

  doc.setTextColor(17, 17, 20);
  doc.text('Total deductions', dedX + 10, totalBoxY + 18);
  drawAlignedINR(
    doc,
    entry.totalDeductions,
    dedX + colHalf - 10,
    totalBoxY + 18,
    9.5,
    true,
    [17, 17, 20]
  );

  y = totalBoxY + 48;

  // Section 4: Net Payable Salary Summary Card
  const netBoxH = entry.notes ? 84 : 74;
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.8);
  doc.rect(margin, y, contentWidth, netBoxH, 'FD');

  doc.setFillColor(24, 24, 27);
  doc.rect(margin, y, 3, netBoxH, 'F');

  doc.setTextColor(82, 82, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('NET PAYABLE SALARY', margin + 16, y + 21);

  doc.setTextColor(17, 17, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(numberToIndianWords(entry.netPay), margin + 16, y + 38);

  doc.setTextColor(113, 113, 122);
  doc.setFontSize(8);
  doc.text(`Bank transfer  ·  ${staff.bankAccount}`, margin + 16, y + 53);

  if (entry.notes) {
    doc.text(`Note: ${entry.notes}`, margin + 16, y + 68);
  }

  drawAlignedINR(
    doc,
    entry.netPay,
    pageWidth - margin - 16,
    y + 42,
    20,
    true,
    [17, 17, 20]
  );

  // Subtle summary line under big Net Pay figure
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(113, 113, 122);
  doc.text(
    `Gross ${formatIndianDigits(entry.grossEarnings)} - Deductions ${formatIndianDigits(entry.totalDeductions)}`,
    pageWidth - margin - 16,
    y + 58,
    { align: 'right' }
  );

  y += netBoxH + 20;

  // Section 5: Verification Strip (matches in-app preview 1:1)
  doc.setDrawColor(228, 228, 231);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);

  const verStats: Array<[string, string]> = [
    ['Issued by', 'Powershift Private Limited Payroll'],
    ['Settlement status', entry.paymentStatus],
    ['Reference ID', entry.id],
  ];
  const verW = contentWidth / 3;
  verStats.forEach(([lbl, val], idx) => {
    const vx = margin + verW * idx;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(113, 113, 122);
    doc.text(lbl, vx, y + 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text(val, vx, y + 29);
  });

  // Pinned Executive A4 Footer
  const footerY = pageHeight - 58;
  doc.setDrawColor(212, 212, 216);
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

  doc.setTextColor(140, 140, 148);
  doc.text(
    `Powershift Private Limited · No 301, 3rd floor, Prestige eva mall, Brigade Road, Bengaluru · ${entry.id}`,
    margin,
    footerY + 30
  );
  doc.text('Page 1 of 1', pageWidth - margin, footerY + 30, { align: 'right' });

  const safeName = staff.name.replace(/[^a-z0-9]+/gi, '_');
  doc.save(`Powershift_Payslip_${staff.id}_${safeName}_${entry.month}.pdf`);
}
