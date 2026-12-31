import type {
  AttendanceCorrectionRequest,
  AttendanceRecord,
  Holiday,
  LeaveRequest,
  PayrollEntry,
  StaffMember,
} from '../types';

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'PS-001',
    name: 'Abu Bakker Siddiq J',
    email: 'abu@powershift.in',
    password: 'Powershift@2026',
    mustChangePassword: true,
    role: 'admin',
    department: 'Creative & Design',
    designation: 'Lead Creative Designer',
    location: 'Bengaluru HQ',
    phone: '+91 ',
    joinDate: '2026-12-30',
    status: 'Active',
    bankAccount: '',
    pan: '',
    uan: '',
    leaveBalances: { casual: 12, sick: 6, earned: 12 },
    salary: {
      baseSalary: 60000,
      hra: 24000,
      allowances: 16000,
      pfDeduction: 1800,
      tdsDeduction: 4000,
      professionalTax: 200,
      customDeductionLabel: 'Group Health Cover',
      customDeductionAmount: 500,
    },
  },
];

export const INITIAL_HOLIDAYS: Holiday[] = [
  {
    id: 'HOL-01',
    date: '2026-01-26',
    name: 'Republic Day',
    type: 'National',
    location: 'All Offices',
    description: 'National public holiday across all locations.',
  },
  {
    id: 'HOL-02',
    date: '2026-03-04',
    name: 'Holi',
    type: 'National',
    location: 'All Offices',
    description: 'Festival of colours.',
  },
  {
    id: 'HOL-03',
    date: '2026-05-01',
    name: 'Labour Day / Maharashtra & Karnataka Day',
    type: 'Regional',
    location: 'Bengaluru HQ & Pune',
    description: 'Regional industrial & office holiday.',
  },
  {
    id: 'HOL-04',
    date: '2026-08-15',
    name: 'Independence Day',
    type: 'National',
    location: 'All Offices',
    description: 'National public holiday.',
  },
  {
    id: 'HOL-05',
    date: '2026-10-02',
    name: 'Gandhi Jayanti',
    type: 'National',
    location: 'All Offices',
    description: 'National public holiday.',
  },
  {
    id: 'HOL-06',
    date: '2026-11-01',
    name: 'Karnataka Rajyotsava',
    type: 'Regional',
    location: 'Bengaluru HQ',
    description: 'State formation day for Bengaluru HQ.',
  },
  {
    id: 'HOL-07',
    date: '2026-11-09',
    name: 'Diwali Studio Break',
    type: 'National',
    location: 'All Offices',
    description: 'Festival of lights holiday.',
  },
  {
    id: 'HOL-08',
    date: '2026-12-25',
    name: 'Christmas Day',
    type: 'National',
    location: 'All Offices',
    description: 'Annual year-end public holiday.',
  },
  {
    id: 'HOL-09',
    date: '2026-12-31',
    name: 'Powershift Year-End Reset',
    type: 'Company',
    location: 'All Offices',
    description: 'Annual inventory & team reset half-year closing holiday.',
  },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [];

export const INITIAL_ATTENDANCE_CORRECTIONS: AttendanceCorrectionRequest[] = [];

export function calculatePayrollRow(
  staff: StaffMember,
  month: string,
  attendance: AttendanceRecord[],
  holidays: Holiday[],
  overrides?: Partial<
    Pick<
      PayrollEntry,
      | 'overtimePay'
      | 'bonus'
      | 'customDeductionAmount'
      | 'customDeductionLabel'
      | 'lopDays'
      | 'paymentStatus'
      | 'paidOn'
      | 'notes'
    >
  >
): PayrollEntry {
  const [yStr, mStr] = month.split('-');
  const year = Number(yStr);
  const mon = Number(mStr);
  const daysInMonth = new Date(year, mon, 0).getDate();

  let workingDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, mon - 1, d);
    const dow = dt.getDay();
    if (dow !== 0 && dow !== 6) workingDays++;
  }

  const holidaySet = new Set(
    holidays.filter((h) => h.date.startsWith(month)).map((h) => h.date)
  );
  const monthRecords = attendance.filter(
    (a) => a.staffId === staff.id && a.date.startsWith(month)
  );

  let presentDays = 0;
  let paidLeaveDays = 0;
  let absentDays = 0;

  for (const rec of monthRecords) {
    if (rec.status === 'Present' || rec.status === 'Late') presentDays += 1;
    else if (rec.status === 'Half Day') {
      presentDays += 0.5;
      absentDays += 0.5;
    } else if (rec.status === 'On Leave') paidLeaveDays += 1;
    else if (rec.status === 'Holiday') presentDays += 1;
    else if (rec.status === 'Absent') absentDays += 1;
  }

  // Include company holidays in the month even if no explicit record was generated yet
  const recordedDates = new Set(monthRecords.map((r) => r.date));
  for (const hDate of holidaySet) {
    const dow = new Date(`${hDate}T00:00:00`).getDay();
    if (dow !== 0 && dow !== 6 && !recordedDates.has(hDate)) {
      presentDays += 1;
    }
  }

  const lopDays = overrides?.lopDays ?? absentDays;
  const { baseSalary, hra, allowances, pfDeduction, tdsDeduction, professionalTax } =
    staff.salary;
  const overtimePay = overrides?.overtimePay ?? 0;
  const bonus = overrides?.bonus ?? 0;
  const customDeductionAmount =
    overrides?.customDeductionAmount ?? staff.salary.customDeductionAmount;
  const customDeductionLabel =
    overrides?.customDeductionLabel ??
    (staff.salary.customDeductionLabel || 'Other Deduction');

  const fixedMonthly = baseSalary + hra + allowances;
  const lopDeduction =
    workingDays > 0 ? Math.round((fixedMonthly / workingDays) * lopDays) : 0;

  const grossEarnings = fixedMonthly + overtimePay + bonus;
  const totalDeductions =
    pfDeduction + tdsDeduction + professionalTax + customDeductionAmount + lopDeduction;
  const netPay = Math.max(0, grossEarnings - totalDeductions);

  return {
    id: `PAY-${staff.id}-${month}`,
    staffId: staff.id,
    month,
    workingDays,
    presentDays,
    paidLeaveDays,
    lopDays,
    baseSalary,
    hra,
    allowances,
    overtimePay,
    bonus,
    pfDeduction,
    tdsDeduction,
    professionalTax,
    customDeductionLabel,
    customDeductionAmount,
    lopDeduction,
    grossEarnings,
    totalDeductions,
    netPay,
    paymentStatus: overrides?.paymentStatus ?? 'Draft',
    paidOn: overrides?.paidOn,
    notes: overrides?.notes,
  };
}

export function buildSeedPayroll(): PayrollEntry[] {
  return [];
}
