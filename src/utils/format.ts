import type { AttendanceRecord, Holiday, PunchSession } from '../types';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatMonthLabel(monthStr: string): string {
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return monthStr;
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatTime24(time24?: string): string {
  if (!time24) return '—';
  const [hhStr, mmStr] = time24.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return time24;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatTime12(time24?: string): string {
  if (!time24) return '—';
  const [hhStr, mmStr] = time24.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return time24;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hr12 = hh % 12 || 12;
  return `${String(hr12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function diffMinutes(checkIn?: string, checkOut?: string): number {
  if (!checkIn || !checkOut) return 0;
  const [h1, m1] = checkIn.split(':').map(Number);
  const [h2, m2] = checkOut.split(':').map(Number);
  const mins = h2 * 60 + m2 - (h1 * 60 + m1);
  return mins > 0 ? mins : 0;
}

export function formatMinutesDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '—';
  const hrs = Math.floor(totalMinutes / 60);
  const rem = totalMinutes % 60;
  return `${hrs}h ${String(rem).padStart(2, '0')}m`;
}

export function calcDurationHours(checkIn?: string, checkOut?: string): string {
  return formatMinutesDuration(diffMinutes(checkIn, checkOut));
}

export function getRecordSessions(
  record?: Pick<AttendanceRecord, 'checkIn' | 'checkOut' | 'sessions'> | null
): PunchSession[] {
  if (!record) return [];
  if (record.sessions && record.sessions.length > 0) return record.sessions;
  if (record.checkIn) {
    return [{ checkIn: record.checkIn, checkOut: record.checkOut }];
  }
  return [];
}

export function isRecordActive(
  record?: Pick<AttendanceRecord, 'checkIn' | 'checkOut' | 'sessions'> | null
): boolean {
  const sessions = getRecordSessions(record);
  return sessions.some((s) => Boolean(s.checkIn) && !s.checkOut);
}

export function calcRecordWorkedMinutes(
  record?: Pick<AttendanceRecord, 'checkIn' | 'checkOut' | 'sessions'> | null
): number {
  const sessions = getRecordSessions(record);
  return sessions.reduce((sum, s) => sum + diffMinutes(s.checkIn, s.checkOut), 0);
}

export function calcRecordDuration(
  record?: Pick<AttendanceRecord, 'checkIn' | 'checkOut' | 'sessions'> | null
): string {
  const sessions = getRecordSessions(record);
  const totalMins = calcRecordWorkedMinutes(record);
  if (totalMins > 0) return formatMinutesDuration(totalMins);
  if (isRecordActive(record)) return 'In shift';
  if (sessions.some((s) => Boolean(s.checkIn) && Boolean(s.checkOut))) return '0h 00m';
  return '—';
}

export function formatSessionsSummary(
  record?: Pick<AttendanceRecord, 'checkIn' | 'checkOut' | 'sessions'> | null
): string {
  const sessions = getRecordSessions(record);
  if (sessions.length === 0) return '—';
  return sessions
    .map(
      (s) =>
        `${formatTime24(s.checkIn)} – ${s.checkOut ? formatTime24(s.checkOut) : 'Active'}`
    )
    .join(', ');
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTime24(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return dates;
  }
  const cur = new Date(start);
  while (cur <= end && dates.length < 90) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

export function calculateLeaveDays(
  startDate: string,
  endDate: string,
  halfDay: boolean,
  holidays: Holiday[]
): { days: number; excludedHolidays: Holiday[]; workingDates: string[] } {
  const allDates = enumerateDates(startDate, endDate);
  const holidayMap = new Map(holidays.map((h) => [h.date, h]));
  const excludedHolidays: Holiday[] = [];
  const workingDates: string[] = [];

  for (const dt of allDates) {
    const dow = new Date(`${dt}T00:00:00`).getDay();
    if (dow === 0 || dow === 6) continue;
    const hol = holidayMap.get(dt);
    if (hol) {
      excludedHolidays.push(hol);
      continue;
    }
    workingDates.push(dt);
  }

  if (halfDay && workingDates.length >= 1) {
    return {
      days: 0.5,
      excludedHolidays,
      workingDates: [workingDates[0]],
    };
  }

  return {
    days: workingDates.length,
    excludedHolidays,
    workingDates,
  };
}

export function numberToIndianWords(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `${parts.join(' ')} Rupees Only`;
}

export function exportToCSV(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}
