import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack no-print">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 size={16} strokeWidth={1.5} color="var(--ps-accent)" />
          ) : t.type === 'error' ? (
            <XCircle size={16} strokeWidth={1.5} color="var(--ps-red)" />
          ) : (
            <Info size={16} strokeWidth={1.5} color="var(--ps-blue)" />
          );

        return (
          <div
            key={t.id}
            style={{
              backgroundColor: 'var(--ps-bg-surface)',
              border: `1px solid ${
                t.type === 'success'
                  ? 'var(--ps-accent-border)'
                  : t.type === 'error'
                  ? 'rgba(229, 72, 77, 0.35)'
                  : 'var(--ps-border)'
              }`,
              borderRadius: 8,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.56)',
            }}
          >
            <div style={{ marginTop: 2, flexShrink: 0 }}>{icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: 13.5, color: '#ffffff' }}>
                {t.title}
              </div>
              {t.description && (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--ps-text-muted)',
                    marginTop: 4,
                  }}
                >
                  {t.description}
                </div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--ps-text-dim)',
                cursor: 'pointer',
                padding: 4,
              }}
              aria-label="Dismiss"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
