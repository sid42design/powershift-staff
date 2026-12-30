import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AttendanceRecord, PunchSession } from '../types';
import {
  calcRecordDuration,
  calcRecordWorkedMinutes,
  formatDate,
  formatMinutesDuration,
  formatSessionsSummary,
  getRecordSessions,
  getTodayISO,
} from '../utils/format';

interface AttendanceEditRequestModalProps {
  initialRecord?: AttendanceRecord | null;
  initialDate?: string;
  onClose: () => void;
}

export const AttendanceEditRequestModal: React.FC<
  AttendanceEditRequestModalProps
> = ({ initialRecord, initialDate, onClose }) => {
  const { currentUser, attendance, requestAttendanceCorrection } = useApp();
  const todayISO = getTodayISO();

  const [date, setDate] = useState(
    initialRecord?.date ?? initialDate ?? todayISO
  );
  const [sessions, setSessions] = useState<PunchSession[]>(() => {
    const existing = getRecordSessions(initialRecord);
    if (existing.length > 0) {
      return existing.map((s) => ({
        checkIn: s.checkIn,
        checkOut: s.checkOut ?? '18:30',
      }));
    }
    return [{ checkIn: '09:30', checkOut: '18:30' }];
  });
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const matchingRecord = useMemo(() => {
    if (!currentUser) return undefined;
    if (initialRecord && initialRecord.date === date) return initialRecord;
    return attendance.find(
      (a) => a.staffId === currentUser.id && a.date === date
    );
  }, [currentUser, initialRecord, attendance, date]);

  if (!currentUser) return null;

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    setError('');
    const rec = attendance.find(
      (a) => a.staffId === currentUser.id && a.date === nextDate
    );
    const existing = getRecordSessions(rec);
    if (existing.length > 0) {
      setSessions(
        existing.map((s) => ({
          checkIn: s.checkIn,
          checkOut: s.checkOut ?? '18:30',
        }))
      );
    }
  };

  const proposedMinutes = calcRecordWorkedMinutes({ sessions });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = requestAttendanceCorrection({
      staffId: currentUser.id,
      attendanceId: matchingRecord?.id,
      date,
      proposedSessions: sessions,
      reason,
    });
    if (!res.ok) {
      setError(res.error ?? 'Check your times and reason');
      return;
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Request login &amp; logout edit</h3>
            <div style={{ fontSize: 12, color: 'var(--ps-text-muted)', marginTop: 2 }}>
              Sent to Admin for approval · {formatDate(date)}
            </div>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'var(--ps-red-tint)',
                  color: '#ffd0d0',
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="req-att-date">
                Attendance date
              </label>
              <input
                id="req-att-date"
                className="input"
                type="date"
                max={todayISO}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                backgroundColor: 'var(--ps-bg-subtle)',
                border: '1px solid var(--ps-hairline)',
                fontSize: 12.5,
              }}
            >
              <div style={{ color: 'var(--ps-text-muted)' }}>
                Current logged record
              </div>
              <div
                className="tabular-nums"
                style={{ color: '#ffffff', fontWeight: 500, marginTop: 4 }}
              >
                {matchingRecord
                  ? `${formatSessionsSummary(matchingRecord)} · ${calcRecordDuration(
                      matchingRecord
                    )} (${matchingRecord.status})`
                  : 'No clock-in recorded for this date'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span className="field-label tabular-nums">
                  Requested login / logout (24h) · Total:{' '}
                  <span style={{ color: '#ffffff' }}>
                    {formatMinutesDuration(proposedMinutes)}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setSessions((prev) => [
                      ...prev,
                      { checkIn: '14:00', checkOut: '18:30' },
                    ])
                  }
                >
                  <Plus size={14} strokeWidth={1.5} />
                  Add session
                </button>
              </div>

              {sessions.map((sess, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr auto',
                    gap: 8,
                    alignItems: 'end',
                  }}
                >
                  <div className="field-group">
                    <label className="field-label">Login (24h)</label>
                    <input
                      className="input"
                      type="time"
                      value={sess.checkIn}
                      onChange={(e) => {
                        setError('');
                        setSessions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, checkIn: e.target.value } : item
                          )
                        );
                      }}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Logout (24h)</label>
                    <input
                      className="input"
                      type="time"
                      value={sess.checkOut ?? ''}
                      onChange={(e) => {
                        setError('');
                        setSessions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, checkOut: e.target.value || undefined }
                              : item
                          )
                        );
                      }}
                    />
                  </div>
                  {sessions.length > 1 && (
                    <button
                      type="button"
                      className="btn-icon danger"
                      onClick={() =>
                        setSessions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove session"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="req-att-reason">
                Reason
              </label>
              <textarea
                id="req-att-reason"
                className="textarea"
                placeholder="Forgot closing punch, field visit, or system delay"
                value={reason}
                onChange={(e) => {
                  setError('');
                  setReason(e.target.value);
                }}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Submit request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
