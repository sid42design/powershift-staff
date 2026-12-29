import React from 'react';
import type {
  AttendanceStatus,
  HolidayType,
  LeaveStatus,
  PayrollEntry,
} from '../types';

type AnyStatus =
  | AttendanceStatus
  | LeaveStatus
  | HolidayType
  | PayrollEntry['paymentStatus']
  | 'Active'
  | 'Inactive';

export const StatusBadge: React.FC<{ status: AnyStatus }> = ({ status }) => {
  let cls = 'badge-neutral';
  switch (status) {
    case 'Present':
    case 'Approved':
    case 'Paid':
    case 'Active':
      cls = 'badge-green';
      break;
    case 'Late':
    case 'Half Day':
    case 'Pending':
    case 'Draft':
    case 'Regional':
      cls = 'badge-amber';
      break;
    case 'Absent':
    case 'Rejected':
    case 'Inactive':
      cls = 'badge-red';
      break;
    case 'On Leave':
    case 'Processed':
    case 'National':
      cls = 'badge-blue';
      break;
    case 'Holiday':
    case 'Company':
      cls = 'badge-accent-soft';
      break;
  }
  return <span className={`badge ${cls}`}>{status}</span>;
};
