import React, { useMemo, useState } from 'react';
import { CalendarDays, Edit2, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { Holiday, HolidayType } from '../types';
import { formatDate } from '../utils/format';

export const HolidayView: React.FC = () => {
  const { currentUser, holidays, saveHoliday, deleteHoliday } = useApp();
  const isAdmin = currentUser?.role === 'admin';

  const [typeFilter, setTypeFilter] = useState<'ALL' | HolidayType>('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Holiday | null>(null);

  const [formDate, setFormDate] = useState('2027-01-26');
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<HolidayType>('National');
  const [formLocation, setFormLocation] = useState('All Offices');
  const [formDesc, setFormDesc] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    return holidays
      .filter((h) => {
        if (typeFilter !== 'ALL' && h.type !== typeFilter) return false;
        if (
          search.trim() &&
          !`${h.name} ${h.location} ${h.description ?? ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [holidays, typeFilter, search]);

  const openAdd = () => {
    setEditingHoliday(null);
    setFormDate('2027-01-14');
    setFormName('');
    setFormType('Company');
    setFormLocation('All Offices');
    setFormDesc('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (h: Holiday) => {
    setEditingHoliday(h);
    setFormDate(h.date);
    setFormName(h.name);
    setFormType(h.type);
    setFormLocation(h.location);
    setFormDesc(h.description ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDate || !formName.trim()) {
      setFormError('Enter both a holiday date and name to continue.');
      return;
    }
    saveHoliday({
      id: editingHoliday?.id,
      date: formDate,
      name: formName.trim(),
      type: formType,
      location: formLocation.trim() || 'All Offices',
      description: formDesc.trim() || undefined,
    });
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company holidays</h1>
          <p className="page-subtitle">
            Company holidays mark attendance automatically and skip leave deductions
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} strokeWidth={1.6} />
            Add holiday
          </button>
        )}
      </div>

      {/* Unboxed Filter Row */}
      <div className="filter-row">
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <Search
            size={15}
            strokeWidth={1.6}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ps-text-dim)',
            }}
          />
          <input
            className="input"
            placeholder="Search holidays"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        <select
          className="select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | HolidayType)}
          style={{ width: 'auto', minWidth: 160 }}
          aria-label="Filter by holiday type"
        >
          <option value="ALL">All types</option>
          <option value="National">National</option>
          <option value="Regional">Regional</option>
          <option value="Company">Company</option>
        </select>

        <div
          className="tabular-nums"
          style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--ps-text-muted)' }}
        >
          {filtered.length} holiday{filtered.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Open Holiday Table */}
      <div className="table-wrap">
        <table className="ps-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Holiday</th>
              <th>Type</th>
              <th>Location</th>
              <th>Notes</th>
              {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={isAdmin ? 6 : 5}
                  style={{ textAlign: 'center', padding: 36, color: 'var(--ps-text-muted)' }}
                >
                  No holidays match the selected filter
                </td>
              </tr>
            ) : (
              filtered.map((h) => {
                const weekday = new Date(`${h.date}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                });
                return (
                  <tr key={h.id}>
                    <td className="tabular-nums">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CalendarDays size={15} strokeWidth={1.6} color="var(--ps-accent)" />
                        <div>
                          <div style={{ fontWeight: 600, color: '#fff' }}>
                            {formatDate(h.date)}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--ps-text-muted)' }}>
                            {weekday}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#fff' }}>{h.name}</td>
                    <td>
                      <StatusBadge status={h.type} />
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12.5,
                          color: 'var(--ps-text-muted)',
                        }}
                      >
                        <MapPin size={13} strokeWidth={1.6} />
                        {h.location}
                      </span>
                    </td>
                    <td style={{ color: 'var(--ps-text-muted)', fontSize: 12.5 }}>
                      {h.description || '—'}
                    </td>
                    {isAdmin && (
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            className="btn-icon"
                            onClick={() => openEdit(h)}
                            title="Edit holiday"
                            aria-label="Edit holiday"
                          >
                            <Edit2 size={14} strokeWidth={1.6} />
                          </button>
                          <button
                            className="btn-icon danger"
                            onClick={() => setDeleteTarget(h)}
                            title="Delete holiday"
                            aria-label="Delete holiday"
                          >
                            <Trash2 size={14} strokeWidth={1.6} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Holiday Modal */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingHoliday ? 'Edit company holiday' : 'Add company holiday'}
              </h3>
              <button
                className="btn-icon"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && (
                  <div
                    style={{
                      padding: '9px 12px',
                      borderRadius: 8,
                      background: 'var(--ps-red-tint)',
                      color: '#ffd0d0',
                      fontSize: 13,
                    }}
                  >
                    {formError}
                  </div>
                )}
                <div className="grid-2">
                  <div className="field-group">
                    <label className="field-label">Date</label>
                    <input
                      className="input"
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Holiday type</label>
                    <select
                      className="select"
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as HolidayType)}
                    >
                      <option value="National">National</option>
                      <option value="Regional">Regional</option>
                      <option value="Company">Company</option>
                    </select>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Holiday name</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Makar Sankranti"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Office coverage</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="All Offices or Bengaluru HQ"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Notes (optional)</label>
                  <textarea
                    className="textarea"
                    placeholder="Short note visible to the team"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingHoliday ? 'Save holiday' : 'Add holiday'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete company holiday?"
        description={`Remove "${deleteTarget?.name}" (${deleteTarget ? formatDate(deleteTarget.date) : ''}). Auto-generated holiday entries for this date will be cleared.`}
        confirmLabel="Delete holiday"
        danger={true}
        onConfirm={() => {
          if (deleteTarget) deleteHoliday(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
