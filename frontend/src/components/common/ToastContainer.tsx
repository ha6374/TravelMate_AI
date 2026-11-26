import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
    >
      {toasts.map((t) => {
        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'error'
            ? AlertCircle
            : t.type === 'warning'
            ? AlertTriangle
            : Info;

        const borderBg =
          t.type === 'success'
            ? 'border-emerald-500 bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text'
            : t.type === 'error'
            ? 'border-red-500 bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text'
            : t.type === 'warning'
            ? 'border-amber-500 bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text'
            : 'border-brand-blue bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text';

        const iconColor =
          t.type === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : t.type === 'error'
            ? 'text-red-600 dark:text-red-400'
            : t.type === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-brand-blue dark:text-blue-400';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl shadow-lg border-l-4 border border-brand-border dark:border-dark-border transition-all animate-slide-up ${borderBg}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              {t.title && <h5 className="font-bold text-xs">{t.title}</h5>}
              <p className="text-xs leading-relaxed text-brand-muted dark:text-dark-muted">{t.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => removeToast(t.id)}
              className="text-brand-muted hover:text-brand-text dark:text-dark-muted dark:hover:text-dark-text p-1.5 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
