import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  Holiday,
  LeaveBalance,
  LeaveRequest,
  LeaveStatus,
  PayrollEntry,
  Role,
  Session,
  StaffMember,
} from '../types';
import {
  buildSeedPayroll,
  calculatePayrollRow,
  INITIAL_ATTENDANCE,
  INITIAL_HOLIDAYS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_STAFF,
} from '../data/seedData';
import {
  calcRecordWorkedMinutes,
  calculateLeaveDays,
  formatMinutesDuration,
  formatTime12,
  getCurrentTime24,
  getRecordSessions,
  getTodayISO,
} from '../utils/format';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface PersistedState {
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  payroll: PayrollEntry[];
}

const STORAGE_KEY = 'powershift_hr_state_v2';
const SESSION_KEY = 'powershift_hr_session_v1';

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.staff?.length && parsed.holidays) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    staff: INITIAL_STAFF,
    attendance: INITIAL_ATTENDANCE,
    leaveRequests: INITIAL_LEAVE_REQUESTS,
    holidays: INITIAL_HOLIDAYS,
    payroll: buildSeedPayroll(),
  };
}

function loadInitialSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Session;
  } catch {
    // Ignore corrupt session
  }
  return null;
}

interface AppContextValue {
  session: Session | null;
  currentUser: StaffMember | null;
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  payroll: PayrollEntry[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;

  // Auth
  login: (
    identifier: string,
    password: string,
    portalRole?: Role
  ) => { ok: boolean; error?: string; suggestedRole?: Role };
  logout: () => void;

  // Attendance
  clockIn: (staffId: string) => void;
  clockOut: (staffId: string) => void;
  upsertAttendance: (record: Omit<AttendanceRecord, 'id'> & { id?: string }) => void;
  bulkMarkAttendance: (
    date: string,
    staffIds: string[],
    status: AttendanceStatus,
    notes?: string
  ) => void;
  deleteAttendance: (id: string) => void;

  // Leave
  applyLeave: (input: {
    staffId: string;
    type: LeaveRequest['type'];
    startDate: string;
    endDate: string;
    halfDay: boolean;
    reason: string;
  }) => { ok: boolean; error?: string };
  cancelLeaveRequest: (id: string) => void;
  reviewLeaveRequest: (
    id: string,
    status: LeaveStatus,
    adminNote?: string
  ) => void;
  updateLeaveRequestAdmin: (req: LeaveRequest) => void;
  updateStaffLeaveBalances: (staffId: string, balances: LeaveBalance) => void;

  // Holidays
  saveHoliday: (holiday: Omit<Holiday, 'id'> & { id?: string }) => void;
  deleteHoliday: (id: string) => void;

  // Staff
  saveStaffMember: (member: Omit<StaffMember, 'id'> & { id?: string }) => void;
  deleteStaffMember: (id: string) => void;

  // Payroll
  syncPayrollMonth: (month: string) => void;
  updatePayrollEntry: (
    id: string,
    updates: Partial<
      Pick<
        PayrollEntry,
        | 'overtimePay'
        | 'bonus'
        | 'customDeductionLabel'
        | 'customDeductionAmount'
        | 'lopDays'
        | 'paymentStatus'
        | 'paidOn'
        | 'notes'
      >
    >
  ) => void;
  markMonthPaid: (month: string) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [session, setSession] = useState<Session | null>(loadInitialSession);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }, [session]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const notify = (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4200);
  };

  const currentUser = useMemo(() => {
    if (!session) return null;
    return state.staff.find((s) => s.id === session.staffId) ?? null;
  }, [session, state.staff]);

  const login = (
    identifier: string,
    password: string,
    portalRole?: Role
  ): { ok: boolean; error?: string; suggestedRole?: Role } => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password.trim()) {
      return { ok: false, error: 'Enter your email or employee ID and your password to sign in.' };
    }
    const found = state.staff.find(
      (s) =>
        s.email.toLowerCase() === cleanId || s.id.toLowerCase() === cleanId
    );
    if (!found) {
      return {
        ok: false,
        error: 'No account matches that email or employee ID. Check your entry or select a demo account.',
      };
    }
    if (found.password !== password) {
      return {
        ok: false,
        error: 'That password is incorrect. Try again or select a demo account.',
      };
    }
    if (found.status !== 'Active') {
      return {
        ok: false,
        error: 'This profile is inactive. Ask an Admin to reactivate your account.',
      };
    }
    if (portalRole && found.role !== portalRole) {
      return {
        ok: false,
        suggestedRole: found.role,
        error:
          portalRole === 'admin'
            ? `${found.name} belongs to the Staff portal.`
            : `${found.name} belongs to the Admin portal.`,
      };
    }

    const nextSession: Session = {
      staffId: found.id,
      role: found.role,
      loggedInAt: new Date().toISOString(),
    };
    setSession(nextSession);
    notify(
      'success',
      `Signed in as ${found.name}`,
      `${found.designation} · ${found.role === 'admin' ? 'Admin' : 'Staff'} portal`
    );
    return { ok: true };
  };

  const logout = () => {
    setSession(null);
    notify('info', 'Signed out', 'Session closed');
  };

  const clockIn = (staffId: string) => {
    const today = getTodayISO();
    const nowTime = getCurrentTime24();
    const isHoliday = state.holidays.find((h) => h.date === today);
    const existing = state.attendance.find(
      (a) => a.staffId === staffId && a.date === today
    );

    const existingSessions = getRecordSessions(existing);
    const openSession = existingSessions.find((s) => Boolean(s.checkIn) && !s.checkOut);
    if (openSession) {
      notify(
        'info',
        'Already clocked in',
        `Active session started at ${formatTime12(openSession.checkIn)}`
      );
      return;
    }

    const nextSessions = [...existingSessions, { checkIn: nowTime }];
    const firstCheckIn = nextSessions[0].checkIn;
    const [hh, mm] = firstCheckIn.split(':').map(Number);
    const isFirstLate = hh > 9 || (hh === 9 && mm > 45);
    const status: AttendanceStatus = existing?.overriddenByAdmin
      ? existing.status
      : isHoliday
      ? 'Present'
      : isFirstLate
      ? 'Late'
      : 'Present';

    const newRecord: AttendanceRecord = {
      id: existing?.id ?? `ATT-${staffId}-${today}`,
      staffId,
      date: today,
      checkIn: firstCheckIn,
      checkOut: undefined,
      sessions: nextSessions,
      status,
      notes: existing?.notes
        ? existing.notes
        : isHoliday
        ? `Holiday shift (${isHoliday.name})`
        : isFirstLate
        ? 'Clocked in after 09:45 AM grace window'
        : undefined,
      overriddenByAdmin: existing?.overriddenByAdmin,
    };

    setState((prev) => ({
      ...prev,
      attendance: existing
        ? prev.attendance.map((a) => (a.id === existing.id ? newRecord : a))
        : [...prev.attendance, newRecord],
    }));

    const sessionNum = nextSessions.length;
    notify(
      'success',
      sessionNum > 1
        ? `Clocked in (Session ${sessionNum}) at ${formatTime12(nowTime)}`
        : `Clocked in at ${formatTime12(nowTime)}`,
      sessionNum > 1
        ? 'New shift session started'
        : status === 'Late'
        ? 'Marked Late (after 09:45 AM)'
        : 'Shift started'
    );
  };

  const clockOut = (staffId: string) => {
    const today = getTodayISO();
    const nowTime = getCurrentTime24();
    const existing = state.attendance.find(
      (a) => a.staffId === staffId && a.date === today
    );
    const existingSessions = getRecordSessions(existing);
    const openIdx = existingSessions.findIndex((s) => Boolean(s.checkIn) && !s.checkOut);

    if (!existing || openIdx === -1) {
      notify('error', 'Clock in first', 'Record a clock-in before clocking out.');
      return;
    }

    const nextSessions = existingSessions.map((s, idx) =>
      idx === openIdx ? { ...s, checkOut: nowTime } : s
    );
    const totalMins = calcRecordWorkedMinutes({
      ...existing,
      sessions: nextSessions,
    });
    const isHoliday = state.holidays.find((h) => h.date === today);
    const firstCheckIn = nextSessions[0].checkIn;
    const [hh, mm] = firstCheckIn.split(':').map(Number);
    const isFirstLate = hh > 9 || (hh === 9 && mm > 45);

    const status: AttendanceStatus = existing.overriddenByAdmin
      ? existing.status
      : isHoliday
      ? 'Present'
      : totalMins > 0 && totalMins < 270
      ? 'Half Day'
      : isFirstLate
      ? 'Late'
      : 'Present';

    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.map((a) =>
        a.id === existing.id
          ? {
              ...a,
              checkIn: firstCheckIn,
              checkOut: nowTime,
              sessions: nextSessions,
              status,
            }
          : a
      ),
    }));

    const durLabel = formatMinutesDuration(totalMins);
    notify(
      'success',
      `Clocked out at ${formatTime12(nowTime)}`,
      `Session ${nextSessions.length} closed${durLabel !== '—' ? ` · Total ${durLabel}` : ''}`
    );
  };

  const upsertAttendance = (
    input: Omit<AttendanceRecord, 'id'> & { id?: string }
  ) => {
    setState((prev) => {
      const existing = prev.attendance.find(
        (a) =>
          (input.id && a.id === input.id) ||
          (a.staffId === input.staffId && a.date === input.date)
      );
      const cleanSessions =
        input.sessions && input.sessions.length > 0
          ? input.sessions.filter((s) => Boolean(s.checkIn))
          : input.checkIn
          ? [{ checkIn: input.checkIn, checkOut: input.checkOut }]
          : undefined;
      const next: AttendanceRecord = {
        ...input,
        id: existing?.id ?? input.id ?? `ATT-${input.staffId}-${input.date}`,
        checkIn: cleanSessions?.[0]?.checkIn ?? input.checkIn,
        checkOut:
          cleanSessions && cleanSessions.length > 0
            ? cleanSessions[cleanSessions.length - 1].checkOut
            : input.checkOut,
        sessions: cleanSessions,
        overriddenByAdmin: true,
      };
      return {
        ...prev,
        attendance: existing
          ? prev.attendance.map((a) => (a.id === existing.id ? next : a))
          : [...prev.attendance, next],
      };
    });
    notify('success', 'Attendance updated', `${input.date} marked as ${input.status}`);
  };

  const bulkMarkAttendance = (
    date: string,
    staffIds: string[],
    status: AttendanceStatus,
    notes?: string
  ) => {
    setState((prev) => {
      const nextAttendance = [...prev.attendance];
      for (const staffId of staffIds) {
        const idx = nextAttendance.findIndex(
          (a) => a.staffId === staffId && a.date === date
        );
        const existingRec = idx >= 0 ? nextAttendance[idx] : undefined;
        const inTime =
          status === 'Present' || status === 'Late'
            ? existingRec?.checkIn ?? (status === 'Late' ? '10:05' : '09:30')
            : undefined;
        const outTime =
          status === 'Present' || status === 'Late'
            ? existingRec?.checkOut ?? '18:30'
            : undefined;
        const rec: AttendanceRecord = {
          id: existingRec ? existingRec.id : `ATT-${staffId}-${date}`,
          staffId,
          date,
          checkIn: inTime,
          checkOut: outTime,
          sessions:
            inTime
              ? existingRec?.sessions && existingRec.sessions.length > 0
                ? existingRec.sessions
                : [{ checkIn: inTime, checkOut: outTime }]
              : undefined,
          status,
          notes: notes || existingRec?.notes,
          overriddenByAdmin: true,
        };
        if (idx >= 0) nextAttendance[idx] = rec;
        else nextAttendance.push(rec);
      }
      return { ...prev, attendance: nextAttendance };
    });
    notify(
      'success',
      'Attendance marked',
      `Updated ${staffIds.length} staff records for ${date}`
    );
  };

  const deleteAttendance = (id: string) => {
    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.filter((a) => a.id !== id),
    }));
    notify('info', 'Attendance record removed');
  };

  const applyLeave = (input: {
    staffId: string;
    type: LeaveRequest['type'];
    startDate: string;
    endDate: string;
    halfDay: boolean;
    reason: string;
  }): { ok: boolean; error?: string } => {
    if (!input.startDate || !input.endDate) {
      return { ok: false, error: 'Please choose both start and end dates.' };
    }
    if (input.endDate < input.startDate) {
      return { ok: false, error: 'End date cannot be earlier than start date.' };
    }
    if (!input.reason.trim()) {
      return { ok: false, error: 'Please provide a brief reason for your leave.' };
    }

    const { days } = calculateLeaveDays(
      input.startDate,
      input.endDate,
      input.halfDay,
      state.holidays
    );
    if (days <= 0) {
      return {
        ok: false,
        error: 'Selected dates only fall on weekends or company holidays.',
      };
    }

    const member = state.staff.find((s) => s.id === input.staffId);
    if (member) {
      const bal = member.leaveBalances;
      if (input.type === 'Casual Leave' && days > bal.casual) {
        return {
          ok: false,
          error: `Insufficient Casual Leave balance (${bal.casual} days available).`,
        };
      }
      if (input.type === 'Sick Leave' && days > bal.sick) {
        return {
          ok: false,
          error: `Insufficient Sick Leave balance (${bal.sick} days available).`,
        };
      }
      if (input.type === 'Earned Leave' && days > bal.earned) {
        return {
          ok: false,
          error: `Insufficient Earned Leave balance (${bal.earned} days available).`,
        };
      }
    }

    const newReq: LeaveRequest = {
      id: `LR-${Math.floor(100 + Math.random() * 900)}`,
      staffId: input.staffId,
      type: input.type,
      startDate: input.startDate,
      endDate: input.halfDay ? input.startDate : input.endDate,
      halfDay: input.halfDay,
      days,
      reason: input.reason.trim(),
      status: 'Pending',
      appliedAt: getTodayISO(),
    };

    setState((prev) => ({
      ...prev,
      leaveRequests: [newReq, ...prev.leaveRequests],
    }));

    notify(
      'success',
      'Leave request submitted',
      `${days} day(s) of ${input.type} awaiting admin approval.`
    );
    return { ok: true };
  };

  const cancelLeaveRequest = (id: string) => {
    setState((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.filter((r) => r.id !== id),
    }));
    notify('info', 'Leave request cancelled');
  };

  const applyLeaveStatusSideEffects = (
    prev: PersistedState,
    req: LeaveRequest,
    newStatus: LeaveStatus,
    adminNote?: string
  ): PersistedState => {
    const oldStatus = req.status;
    let nextStaff = prev.staff;
    let nextAttendance = [...prev.attendance];

    const { workingDates } = calculateLeaveDays(
      req.startDate,
      req.endDate,
      req.halfDay,
      prev.holidays
    );

    const adjustBalance = (delta: number) => {
      if (req.type === 'Unpaid Leave') return;
      nextStaff = nextStaff.map((s) => {
        if (s.id !== req.staffId) return s;
        const b = { ...s.leaveBalances };
        if (req.type === 'Casual Leave') b.casual = Math.max(0, b.casual + delta);
        if (req.type === 'Sick Leave') b.sick = Math.max(0, b.sick + delta);
        if (req.type === 'Earned Leave') b.earned = Math.max(0, b.earned + delta);
        return { ...s, leaveBalances: b };
      });
    };

    if (oldStatus !== 'Approved' && newStatus === 'Approved') {
      adjustBalance(-req.days);
      for (const dt of workingDates) {
        const idx = nextAttendance.findIndex(
          (a) => a.staffId === req.staffId && a.date === dt
        );
        const leaveAtt: AttendanceRecord = {
          id: idx >= 0 ? nextAttendance[idx].id : `ATT-${req.staffId}-${dt}`,
          staffId: req.staffId,
          date: dt,
          status: req.halfDay ? 'Half Day' : 'On Leave',
          notes: `${req.type}: ${req.reason}`,
        };
        if (idx >= 0) nextAttendance[idx] = leaveAtt;
        else nextAttendance.push(leaveAtt);
      }
    } else if (oldStatus === 'Approved' && newStatus !== 'Approved') {
      adjustBalance(+req.days);
      nextAttendance = nextAttendance.filter(
        (a) =>
          !(
            a.staffId === req.staffId &&
            workingDates.includes(a.date) &&
            (a.status === 'On Leave' || a.status === 'Half Day') &&
            !a.overriddenByAdmin
          )
      );
    }

    const updatedRequests = prev.leaveRequests.map((r) =>
      r.id === req.id
        ? {
            ...r,
            status: newStatus,
            reviewedBy: currentUser?.name ?? 'Powershift Admin',
            adminNote: adminNote !== undefined ? adminNote : r.adminNote,
          }
        : r
    );

    return {
      ...prev,
      staff: nextStaff,
      attendance: nextAttendance,
      leaveRequests: updatedRequests,
    };
  };

  const reviewLeaveRequest = (
    id: string,
    status: LeaveStatus,
    adminNote?: string
  ) => {
    setState((prev) => {
      const req = prev.leaveRequests.find((r) => r.id === id);
      if (!req) return prev;
      return applyLeaveStatusSideEffects(prev, req, status, adminNote);
    });
    notify(
      status === 'Approved' ? 'success' : 'info',
      `Leave ${status.toLowerCase()}`,
      `Request ${id} updated.`
    );
  };

  const updateLeaveRequestAdmin = (updated: LeaveRequest) => {
    setState((prev) => {
      const existing = prev.leaveRequests.find((r) => r.id === updated.id);
      if (!existing) return prev;
      const { days } = calculateLeaveDays(
        updated.startDate,
        updated.endDate,
        updated.halfDay,
        prev.holidays
      );
      const nextReq = { ...updated, days: days || updated.days };
      // Revert old approval side effects if needed, then apply new
      let intermediate =
        existing.status === 'Approved'
          ? applyLeaveStatusSideEffects(prev, existing, 'Pending')
          : prev;
      intermediate = {
        ...intermediate,
        leaveRequests: intermediate.leaveRequests.map((r) =>
          r.id === nextReq.id ? { ...nextReq, status: 'Pending' } : r
        ),
      };
      if (nextReq.status !== 'Pending') {
        return applyLeaveStatusSideEffects(
          intermediate,
          { ...nextReq, status: 'Pending' },
          nextReq.status,
          nextReq.adminNote
        );
      }
      return {
        ...intermediate,
        leaveRequests: intermediate.leaveRequests.map((r) =>
          r.id === nextReq.id ? nextReq : r
        ),
      };
    });
    notify('success', 'Leave record updated', `Request ${updated.id} saved.`);
  };

  const updateStaffLeaveBalances = (staffId: string, balances: LeaveBalance) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === staffId ? { ...s, leaveBalances: balances } : s
      ),
    }));
    notify('success', 'Leave balances updated');
  };

  const saveHoliday = (input: Omit<Holiday, 'id'> & { id?: string }) => {
    setState((prev) => {
      const existing = input.id
        ? prev.holidays.find((h) => h.id === input.id)
        : undefined;
      const holiday: Holiday = {
        ...input,
        id: existing?.id ?? `HOL-${String(prev.holidays.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`,
      };

      const nextHolidays = existing
        ? prev.holidays.map((h) => (h.id === holiday.id ? holiday : h))
        : [...prev.holidays, holiday];

      // Automatically reflect holiday in attendance for active staff if not overridden
      let nextAttendance = [...prev.attendance];
      if (existing && existing.date !== holiday.date) {
        nextAttendance = nextAttendance.filter(
          (a) =>
            !(
              a.date === existing.date &&
              a.status === 'Holiday' &&
              !a.overriddenByAdmin
            )
        );
      }

      const dow = new Date(`${holiday.date}T00:00:00`).getDay();
      if (dow !== 0 && dow !== 6) {
        for (const member of prev.staff.filter((s) => s.status === 'Active')) {
          const idx = nextAttendance.findIndex(
            (a) => a.staffId === member.id && a.date === holiday.date
          );
          if (idx >= 0) {
            if (!nextAttendance[idx].overriddenByAdmin) {
              nextAttendance[idx] = {
                ...nextAttendance[idx],
                status: 'Holiday',
                checkIn: undefined,
                checkOut: undefined,
                notes: holiday.name,
              };
            }
          } else {
            nextAttendance.push({
              id: `ATT-${member.id}-${holiday.date}`,
              staffId: member.id,
              date: holiday.date,
              status: 'Holiday',
              notes: holiday.name,
            });
          }
        }
      }

      return {
        ...prev,
        holidays: nextHolidays.sort((a, b) => a.date.localeCompare(b.date)),
        attendance: nextAttendance,
      };
    });
    notify('success', 'Holiday saved', `${input.name} synced with attendance & leave.`);
  };

  const deleteHoliday = (id: string) => {
    setState((prev) => {
      const target = prev.holidays.find((h) => h.id === id);
      const nextHolidays = prev.holidays.filter((h) => h.id !== id);
      const nextAttendance = target
        ? prev.attendance.filter(
            (a) =>
              !(
                a.date === target.date &&
                a.status === 'Holiday' &&
                !a.overriddenByAdmin
              )
          )
        : prev.attendance;
      return { ...prev, holidays: nextHolidays, attendance: nextAttendance };
    });
    notify('info', 'Holiday deleted', 'Attendance & leave calendar updated.');
  };

  const saveStaffMember = (input: Omit<StaffMember, 'id'> & { id?: string }) => {
    setState((prev) => {
      const existing = input.id
        ? prev.staff.find((s) => s.id === input.id)
        : undefined;
      let nextId = input.id;
      if (!nextId) {
        const nums = prev.staff
          .map((s) => Number(s.id.replace(/\D/g, '')))
          .filter((n) => !Number.isNaN(n));
        const maxNum = nums.length ? Math.max(...nums) : 0;
        nextId = `PS-${String(maxNum + 1).padStart(3, '0')}`;
      }
      const member: StaffMember = { ...input, id: nextId };
      const nextStaff = existing
        ? prev.staff.map((s) => (s.id === member.id ? member : s))
        : [...prev.staff, member];
      return { ...prev, staff: nextStaff };
    });
    notify('success', 'Staff profile saved', `${input.name} updated.`);
  };

  const deleteStaffMember = (id: string) => {
    if (session?.staffId === id) {
      notify('error', 'Cannot delete active session', 'You cannot remove your own active admin profile.');
      return;
    }
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.staffId !== id),
      leaveRequests: prev.leaveRequests.filter((l) => l.staffId !== id),
      payroll: prev.payroll.filter((p) => p.staffId !== id),
    }));
    notify('info', 'Employee removed', `Profile ${id} and associated logs deleted.`);
  };

  const syncPayrollMonth = (month: string) => {
    setState((prev) => {
      const existingMap = new Map(
        prev.payroll.filter((p) => p.month === month).map((p) => [p.staffId, p])
      );
      const otherMonths = prev.payroll.filter((p) => p.month !== month);
      const regenerated = prev.staff
        .filter((s) => s.status === 'Active')
        .map((s) => {
          const prevEntry = existingMap.get(s.id);
          return calculatePayrollRow(s, month, prev.attendance, prev.holidays, {
            overtimePay: prevEntry?.overtimePay,
            bonus: prevEntry?.bonus,
            customDeductionAmount: prevEntry?.customDeductionAmount,
            customDeductionLabel: prevEntry?.customDeductionLabel,
            paymentStatus: prevEntry?.paymentStatus ?? 'Draft',
            paidOn: prevEntry?.paidOn,
            notes: prevEntry?.notes,
          });
        });
      return { ...prev, payroll: [...otherMonths, ...regenerated] };
    });
    notify('success', 'Payroll recalculated', `Synced ${month} from attendance & salary structures.`);
  };

  const updatePayrollEntry = (
    id: string,
    updates: Partial<
      Pick<
        PayrollEntry,
        | 'overtimePay'
        | 'bonus'
        | 'customDeductionLabel'
        | 'customDeductionAmount'
        | 'lopDays'
        | 'paymentStatus'
        | 'paidOn'
        | 'notes'
      >
    >
  ) => {
    setState((prev) => ({
      ...prev,
      payroll: prev.payroll.map((p) => {
        if (p.id !== id) return p;
        const staffMember = prev.staff.find((s) => s.id === p.staffId);
        if (!staffMember) return p;
        return calculatePayrollRow(
          staffMember,
          p.month,
          prev.attendance,
          prev.holidays,
          {
            overtimePay: updates.overtimePay ?? p.overtimePay,
            bonus: updates.bonus ?? p.bonus,
            customDeductionLabel:
              updates.customDeductionLabel ?? p.customDeductionLabel,
            customDeductionAmount:
              updates.customDeductionAmount ?? p.customDeductionAmount,
            lopDays: updates.lopDays ?? p.lopDays,
            paymentStatus: updates.paymentStatus ?? p.paymentStatus,
            paidOn: updates.paidOn !== undefined ? updates.paidOn : p.paidOn,
            notes: updates.notes !== undefined ? updates.notes : p.notes,
          }
        );
      }),
    }));
    notify('success', 'Payroll entry updated');
  };

  const markMonthPaid = (month: string) => {
    const today = getTodayISO();
    setState((prev) => ({
      ...prev,
      payroll: prev.payroll.map((p) =>
        p.month === month
          ? { ...p, paymentStatus: 'Paid', paidOn: p.paidOn || today }
          : p
      ),
    }));
    notify('success', 'Payroll marked Paid', `All ${month} payslips finalized and marked Paid.`);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh: PersistedState = {
      staff: INITIAL_STAFF,
      attendance: INITIAL_ATTENDANCE,
      leaveRequests: INITIAL_LEAVE_REQUESTS,
      holidays: INITIAL_HOLIDAYS,
      payroll: buildSeedPayroll(),
    };
    setState(fresh);
    notify('info', 'Demo data restored', 'Sample team, attendance, leave & payroll reset.');
  };

  return (
    <AppContext.Provider
      value={{
        session,
        currentUser,
        staff: state.staff,
        attendance: state.attendance,
        leaveRequests: state.leaveRequests,
        holidays: state.holidays,
        payroll: state.payroll,
        toasts,
        dismissToast,
        notify,
        login,
        logout,
        clockIn,
        clockOut,
        upsertAttendance,
        bulkMarkAttendance,
        deleteAttendance,
        applyLeave,
        cancelLeaveRequest,
        reviewLeaveRequest,
        updateLeaveRequestAdmin,
        updateStaffLeaveBalances,
        saveHoliday,
        deleteHoliday,
        saveStaffMember,
        deleteStaffMember,
        syncPayrollMonth,
        updatePayrollEntry,
        markMonthPaid,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
