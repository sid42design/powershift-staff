export type Role = 'staff' | 'admin';

export type AttendanceStatus =
  | 'Present'
  | 'Half Day'
  | 'Late'
  | 'Absent'
  | 'On Leave'
  | 'Holiday';

export type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Unpaid Leave';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export type HolidayType = 'National' | 'Regional' | 'Company';

export interface LeaveBalance {
  casual: number;
  sick: number;
  earned: number;
}

export interface SalaryStructure {
  baseSalary: number;        // Monthly Basic Salary (INR)
  hra: number;               // House Rent Allowance
  allowances: number;        // Conveyance / Special / Motor Commute Allowance
  pfDeduction: number;       // Employee Provident Fund
  tdsDeduction: number;      // Income Tax / TDS
  professionalTax: number;   // Monthly PT
  customDeductionLabel?: string;
  customDeductionAmount: number;
}

export interface StaffMember {
  id: string;                // e.g., "PS-001"
  name: string;
  email: string;
  password: string;          // Account sign-in password
  mustChangePassword?: boolean;
  role: Role;
  department: string;
  designation: string;
  location: string;
  phone: string;
  joinDate: string;          // YYYY-MM-DD
  status: 'Active' | 'Inactive';
  bankAccount: string;       // e.g., "HDFC •••• 4821"
  pan: string;               // e.g., "ABCDE1234F"
  uan: string;               // Universal Account Number for PF
  leaveBalances: LeaveBalance;
  salary: SalaryStructure;
}

export interface PunchSession {
  checkIn: string;           // HH:mm (24h)
  checkOut?: string;         // HH:mm (24h)
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  date: string;              // YYYY-MM-DD
  checkIn?: string;          // First clock-in HH:mm (24h)
  checkOut?: string;         // Last clock-out HH:mm (24h)
  sessions?: PunchSession[]; // Individual punch-in / punch-out intervals
  status: AttendanceStatus;
  notes?: string;
  overriddenByAdmin?: boolean;
}

export type CorrectionStatus = 'Pending' | 'Approved' | 'Rejected';

export interface AttendanceCorrectionRequest {
  id: string;
  staffId: string;
  attendanceId?: string;
  date: string;
  originalSessions?: PunchSession[];
  proposedSessions: PunchSession[];
  proposedStatus?: AttendanceStatus;
  reason: string;
  status: CorrectionStatus;
  appliedAt: string;
  reviewedBy?: string;
  adminNote?: string;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  type: LeaveType;
  startDate: string;         // YYYY-MM-DD
  endDate: string;           // YYYY-MM-DD
  halfDay: boolean;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedAt: string;         // YYYY-MM-DD
  reviewedBy?: string;
  adminNote?: string;
}

export interface Holiday {
  id: string;
  date: string;              // YYYY-MM-DD
  name: string;
  type: HolidayType;
  location: string;          // e.g., "All Offices", "Bengaluru HQ"
  description?: string;
}

export interface PayrollEntry {
  id: string;
  staffId: string;
  month: string;             // YYYY-MM
  workingDays: number;
  presentDays: number;
  paidLeaveDays: number;
  lopDays: number;           // Loss of Pay / Unpaid absent days
  baseSalary: number;
  hra: number;
  allowances: number;
  overtimePay: number;
  bonus: number;
  pfDeduction: number;
  tdsDeduction: number;
  professionalTax: number;
  customDeductionLabel: string;
  customDeductionAmount: number;
  lopDeduction: number;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  paymentStatus: 'Draft' | 'Processed' | 'Paid';
  paidOn?: string;           // YYYY-MM-DD
  notes?: string;
}

export interface Session {
  staffId: string;
  role: Role;
  viewMode?: Role;
  loggedInAt: string;
}
