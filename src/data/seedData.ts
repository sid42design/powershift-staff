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
    name: 'Aarav Kulkarni',
    email: 'admin@powershift.in',
    password: 'password123',
    role: 'admin',
    department: 'Operations & HR',
    designation: 'Head of People & Ops',
    location: 'Bengaluru HQ',
    phone: '+91 98450 22190',
    joinDate: '2023-04-10',
    status: 'Active',
    bankAccount: 'HDFC •••• 4821',
    pan: 'AFZPK4912Q',
    uan: '101488291024',
    leaveBalances: { casual: 8, sick: 6, earned: 12 },
    salary: {
      baseSalary: 58000,
      hra: 23200,
      allowances: 14800,
      pfDeduction: 1800,
      tdsDeduction: 4200,
      professionalTax: 200,
      customDeductionLabel: 'Group Health Cover',
      customDeductionAmount: 500,
    },
  },
  {
    id: 'PS-002',
    name: 'Rohan Deshmukh',
    email: 'rohan@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'Design & Merch',
    designation: 'Senior Graphic & Apparel Designer',
    location: 'Bengaluru HQ',
    phone: '+91 99012 44810',
    joinDate: '2023-08-01',
    status: 'Active',
    bankAccount: 'ICICI •••• 9104',
    pan: 'BGLPD8821M',
    uan: '101509832211',
    leaveBalances: { casual: 6, sick: 5, earned: 9 },
    salary: {
      baseSalary: 42000,
      hra: 16800,
      allowances: 9200,
      pfDeduction: 1800,
      tdsDeduction: 2100,
      professionalTax: 200,
      customDeductionLabel: 'Studio Gear Advance',
      customDeductionAmount: 0,
    },
  },
  {
    id: 'PS-003',
    name: 'Meera Krishnan',
    email: 'meera@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'E-Commerce',
    designation: 'Storefront & Growth Lead',
    location: 'Bengaluru HQ',
    phone: '+91 97411 83201',
    joinDate: '2024-01-15',
    status: 'Active',
    bankAccount: 'AXIS •••• 3319',
    pan: 'CMKPK2209R',
    uan: '101621094432',
    leaveBalances: { casual: 7, sick: 6, earned: 10 },
    salary: {
      baseSalary: 45000,
      hra: 18000,
      allowances: 11000,
      pfDeduction: 1800,
      tdsDeduction: 2600,
      professionalTax: 200,
      customDeductionLabel: 'Group Health Cover',
      customDeductionAmount: 500,
    },
  },
  {
    id: 'PS-004',
    name: 'Kabir Malhotra',
    email: 'kabir@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'Fulfillment',
    designation: 'Warehouse & Dispatch Supervisor',
    location: 'Bengaluru HQ',
    phone: '+91 96118 70942',
    joinDate: '2023-11-06',
    status: 'Active',
    bankAccount: 'SBI •••• 7742',
    pan: 'DFMPM5510K',
    uan: '101587123009',
    leaveBalances: { casual: 4, sick: 4, earned: 7 },
    salary: {
      baseSalary: 32000,
      hra: 12800,
      allowances: 6200,
      pfDeduction: 1800,
      tdsDeduction: 800,
      professionalTax: 200,
      customDeductionLabel: 'Helmet & Commute',
      customDeductionAmount: 0,
    },
  },
  {
    id: 'PS-005',
    name: 'Ananya Nair',
    email: 'ananya@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'Community & Media',
    designation: 'Motor Community Producer',
    location: 'Remote (Kochi)',
    phone: '+91 98952 11904',
    joinDate: '2024-06-03',
    status: 'Active',
    bankAccount: 'HDFC •••• 6190',
    pan: 'ENBPN9912L',
    uan: '101701928374',
    leaveBalances: { casual: 8, sick: 6, earned: 8 },
    salary: {
      baseSalary: 38000,
      hra: 15200,
      allowances: 8800,
      pfDeduction: 1800,
      tdsDeduction: 1500,
      professionalTax: 200,
      customDeductionLabel: 'Group Health Cover',
      customDeductionAmount: 500,
    },
  },
  {
    id: 'PS-006',
    name: 'Vikramaditya Joshi',
    email: 'vikram@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'B2B & Dealers',
    designation: 'Dealer Partnerships Executive',
    location: 'Pune Field',
    phone: '+91 98230 55419',
    joinDate: '2024-03-18',
    status: 'Active',
    bankAccount: 'KOTAK •••• 1258',
    pan: 'FJKPJ3314A',
    uan: '101644812093',
    leaveBalances: { casual: 5, sick: 5, earned: 9 },
    salary: {
      baseSalary: 36000,
      hra: 14400,
      allowances: 9600,
      pfDeduction: 1800,
      tdsDeduction: 1300,
      professionalTax: 200,
      customDeductionLabel: 'Travel Float Adjustment',
      customDeductionAmount: 0,
    },
  },
  {
    id: 'PS-007',
    name: 'Sneha Rao',
    email: 'sneha@powershift.in',
    password: 'password123',
    role: 'staff',
    department: 'Customer Care',
    designation: 'Customer Support Specialist',
    location: 'Bengaluru HQ',
    phone: '+91 99804 61233',
    joinDate: '2025-02-10',
    status: 'Active',
    bankAccount: 'ICICI •••• 8045',
    pan: 'GHKPR7712N',
    uan: '101812394055',
    leaveBalances: { casual: 9, sick: 6, earned: 6 },
    salary: {
      baseSalary: 28000,
      hra: 11200,
      allowances: 5800,
      pfDeduction: 1800,
      tdsDeduction: 400,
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

// Generate realistic December 2026 attendance up to 2026-12-28 (leaving Dec 29 open for live clock-in demo!)
function buildSeedAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const holidayDates = new Set(INITIAL_HOLIDAYS.map((h) => h.date));
  const staffIds = INITIAL_STAFF.map((s) => s.id);

  // Approved leave dates in Dec 2026
  const leaveMap: Record<string, Set<string>> = {
    'PS-004': new Set(['2026-12-14', '2026-12-15']),
    'PS-005': new Set(['2026-12-21', '2026-12-22']),
    'PS-002': new Set(['2026-12-10']),
  };

  const lateDays: Record<string, Set<number>> = {
    'PS-002': new Set([4, 17]),
    'PS-004': new Set([8, 23]),
    'PS-006': new Set([11]),
  };

  const halfDays: Record<string, Set<number>> = {
    'PS-003': new Set([18]),
    'PS-007': new Set([9]),
  };

  const absentDays: Record<string, Set<number>> = {
    'PS-004': new Set([28]),
    'PS-006': new Set([22]),
  };

  // Seed Nov 2026 (full month) + Dec 2026 (up to Dec 29)
  const now = new Date();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  const months: Array<{ year: number; month: number; maxDay: number }> = [
    { year: 2026, month: 11, maxDay: 30 },
    { year: 2026, month: 12, maxDay: 29 },
  ];

  for (const { year, month, maxDay } of months) {
    for (let day = 1; day <= maxDay; day++) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const dateStr = `${year}-${mm}-${dd}`;
      if (dateStr === todayISO) continue;
      const dow = new Date(`${dateStr}T00:00:00`).getDay();

      if (dow === 0 || dow === 6) continue;

      if (holidayDates.has(dateStr)) {
        const hol = INITIAL_HOLIDAYS.find((h) => h.date === dateStr);
        for (const staffId of staffIds) {
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            status: 'Holiday',
            notes: hol?.name ?? 'Company Holiday',
          });
        }
        continue;
      }

      for (let i = 0; i < staffIds.length; i++) {
        const staffId = staffIds[i];

        if (month === 12 && leaveMap[staffId]?.has(dateStr)) {
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            status: 'On Leave',
            notes: 'Approved leave',
          });
          continue;
        }

        if (month === 12 && absentDays[staffId]?.has(day)) {
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            status: 'Absent',
            notes: 'Unscheduled absence',
          });
          continue;
        }

        if (month === 12 && halfDays[staffId]?.has(day)) {
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            checkIn: '09:32',
            checkOut: '13:45',
            sessions: [{ checkIn: '09:32', checkOut: '13:45' }],
            status: 'Half Day',
            notes: 'Personal half-day permission',
          });
          continue;
        }

        if (month === 12 && lateDays[staffId]?.has(day)) {
          const inT = `10:${12 + ((i * 5 + day) % 28)}`;
          const outT = `18:${35 + ((i * 3 + day) % 20)}`;
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            checkIn: inT,
            checkOut: outT,
            sessions: [{ checkIn: inT, checkOut: outT }],
            status: 'Late',
            notes: 'Traffic delay',
          });
          continue;
        }

        // Seed realistic multi-session split-shift examples on Dec 28 & Dec 29
        if (month === 12 && (day === 28 || day === 29) && (staffId === 'PS-002' || staffId === 'PS-003')) {
          records.push({
            id: `ATT-${staffId}-${dateStr}`,
            staffId,
            date: dateStr,
            checkIn: '09:18',
            checkOut: '18:42',
            sessions: [
              { checkIn: '09:18', checkOut: '13:05' },
              { checkIn: '13:55', checkOut: '18:42' },
            ],
            status: 'Present',
            notes: 'Midday break logged',
          });
          continue;
        }

        const inMin = String(15 + ((i * 7 + day) % 22)).padStart(2, '0');
        const outMin = String(15 + ((i * 11 + day) % 40)).padStart(2, '0');
        const inT = `09:${inMin}`;
        const outT = `18:${outMin}`;
        records.push({
          id: `ATT-${staffId}-${dateStr}`,
          staffId,
          date: dateStr,
          checkIn: inT,
          checkOut: outT,
          sessions: [{ checkIn: inT, checkOut: outT }],
          status: 'Present',
        });
      }
    }
  }

  // Live today records: leave PS-002 (Rohan) ready to clock in & out multiple times live
  const alreadyInToday: Array<{
    id: string;
    sessions: Array<{ checkIn: string; checkOut?: string }>;
    status: 'Present' | 'Late';
    notes?: string;
  }> = [
    {
      id: 'PS-001',
      sessions: [{ checkIn: '09:12' }],
      status: 'Present',
    },
    {
      id: 'PS-003',
      sessions: [
        { checkIn: '09:15', checkOut: '12:40' },
        { checkIn: '13:25' },
      ],
      status: 'Present',
      notes: 'Afternoon session active',
    },
    {
      id: 'PS-005',
      sessions: [{ checkIn: '09:41' }],
      status: 'Present',
    },
    {
      id: 'PS-006',
      sessions: [{ checkIn: '10:08' }],
      status: 'Late',
      notes: 'Field visit morning start',
    },
  ];
  for (const entry of alreadyInToday) {
    const firstIn = entry.sessions[0].checkIn;
    const lastOut = entry.sessions[entry.sessions.length - 1].checkOut;
    records.push({
      id: `ATT-${entry.id}-${todayISO}`,
      staffId: entry.id,
      date: todayISO,
      checkIn: firstIn,
      checkOut: lastOut,
      sessions: entry.sessions,
      status: entry.status,
      notes: entry.notes,
    });
  }

  return records;
}

export const INITIAL_ATTENDANCE: AttendanceRecord[] = buildSeedAttendance();

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: 'LR-101',
    staffId: 'PS-002',
    type: 'Casual Leave',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    halfDay: false,
    days: 1,
    reason: 'Family registration paperwork in morning.',
    status: 'Approved',
    appliedAt: '2026-12-06',
    reviewedBy: 'Aarav Kulkarni',
    adminNote: 'Approved — handoff shared with Meera.',
  },
  {
    id: 'LR-102',
    staffId: 'PS-004',
    type: 'Sick Leave',
    startDate: '2026-12-14',
    endDate: '2026-12-15',
    halfDay: false,
    days: 2,
    reason: 'Viral fever and recovery rest advised by doctor.',
    status: 'Approved',
    appliedAt: '2026-12-14',
    reviewedBy: 'Aarav Kulkarni',
    adminNote: 'Take care, dispatch covered by Vikram.',
  },
  {
    id: 'LR-103',
    staffId: 'PS-005',
    type: 'Earned Leave',
    startDate: '2026-12-21',
    endDate: '2026-12-22',
    halfDay: false,
    days: 2,
    reason: 'Travelling back to Kochi for family function.',
    status: 'Approved',
    appliedAt: '2026-12-12',
    reviewedBy: 'Aarav Kulkarni',
    adminNote: 'Approved. Scheduled posts queued.',
  },
  {
    id: 'LR-104',
    staffId: 'PS-002',
    type: 'Casual Leave',
    startDate: '2027-01-04',
    endDate: '2027-01-05',
    halfDay: false,
    days: 2,
    reason: 'Motorcycle ride trip to Coorg over the extended weekend.',
    status: 'Pending',
    appliedAt: '2026-12-27',
  },
  {
    id: 'LR-105',
    staffId: 'PS-007',
    type: 'Sick Leave',
    startDate: '2026-12-30',
    endDate: '2026-12-30',
    halfDay: true,
    days: 0.5,
    reason: 'Dental follow-up appointment in Indiranagar.',
    status: 'Pending',
    appliedAt: '2026-12-28',
  },
  {
    id: 'LR-106',
    staffId: 'PS-003',
    type: 'Earned Leave',
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    halfDay: false,
    days: 2,
    reason: 'Year-end sale wrap-up overlaps; requesting post-sale off.',
    status: 'Rejected',
    appliedAt: '2026-12-22',
    reviewedBy: 'Aarav Kulkarni',
    adminNote: 'Year-end sale peak window — please reschedule to Jan.',
  },
];

export const INITIAL_ATTENDANCE_CORRECTIONS: AttendanceCorrectionRequest[] = [
  {
    id: 'AC-101',
    staffId: 'PS-004',
    attendanceId: 'ATT-PS-004-2026-12-28',
    date: '2026-12-28',
    originalSessions: [{ checkIn: '09:30', checkOut: '18:30' }],
    proposedSessions: [{ checkIn: '09:10', checkOut: '19:05' }],
    proposedStatus: 'Present',
    reason: 'Stayed late for carrier dispatch handover after terminal sign-off.',
    status: 'Pending',
    appliedAt: '2026-12-29',
  },
];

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
  const entries: PayrollEntry[] = [];
  // November 2026: Paid
  for (const staff of INITIAL_STAFF) {
    const bonus = staff.id === 'PS-003' ? 3500 : staff.id === 'PS-002' ? 2000 : 0;
    const overtimePay = staff.id === 'PS-004' ? 1800 : 0;
    entries.push(
      calculatePayrollRow(staff, '2026-11', INITIAL_ATTENDANCE, INITIAL_HOLIDAYS, {
        bonus,
        overtimePay,
        paymentStatus: 'Paid',
        paidOn: '2026-12-01',
        notes: 'November 2026 cycle settled via NEFT.',
      })
    );
  }
  // December 2026: Processed / Draft (Year-End Sale bonus for select team)
  for (const staff of INITIAL_STAFF) {
    const bonus =
      staff.id === 'PS-003'
        ? 5000
        : staff.id === 'PS-002'
        ? 3000
        : staff.id === 'PS-004'
        ? 2500
        : 0;
    const overtimePay = staff.id === 'PS-004' ? 2200 : staff.id === 'PS-007' ? 1200 : 0;
    entries.push(
      calculatePayrollRow(staff, '2026-12', INITIAL_ATTENDANCE, INITIAL_HOLIDAYS, {
        bonus,
        overtimePay,
        paymentStatus: 'Processed',
        notes: 'Year-End Sale campaign payout included.',
      })
    );
  }
  return entries;
}
