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
  let cls = 'status-neutral';
  switch (status) {
    case 'Present':
    case 'Approved':
    case 'Paid':
    case 'Active':
      cls = 'status-green';
      break;
    case 'Late':
    case 'Half Day':
    case 'Pending':
    case 'Draft':
    case 'Regional':
      cls = 'status-amber';
      break;
    case 'Absent':
    case 'Rejected':
    case 'Inactive':
      cls = 'status-red';
      break;
    case 'On Leave':
    case 'Processed':
    case 'National':
      cls = 'status-blue';
      break;
    case 'Holiday':
    case 'Company':
      cls = 'status-accent';
      break;
  }
  return (
    <span className={`status-inline ${cls}`}>
      <span className="status-inline-dot" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
