import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print"
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        zIndex: 200,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 360,
        width: 'calc(100vw - 40px)',
      }}
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 size={16} strokeWidth={1.6} color="var(--ps-accent)" />
          ) : t.type === 'error' ? (
            <XCircle size={16} strokeWidth={1.6} color="var(--ps-red)" />
          ) : (
            <Info size={16} strokeWidth={1.6} color="var(--ps-blue)" />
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
                  ? 'rgba(255, 92, 92, 0.4)'
                  : 'var(--ps-border)'
              }`,
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div style={{ marginTop: 2, flexShrink: 0 }}>{icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#ffffff' }}>
                {t.title}
              </div>
              {t.description && (
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--ps-text-muted)',
                    marginTop: 2,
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
                padding: 2,
              }}
              aria-label="Dismiss"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
