import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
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
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-100'
            : t.type === 'error'
            ? 'border-red-500 bg-red-50 dark:bg-red-950/80 text-red-900 dark:text-red-100'
            : t.type === 'warning'
            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/80 text-amber-900 dark:text-amber-100'
            : 'border-blue-500 bg-blue-50 dark:bg-blue-950/80 text-blue-900 dark:text-blue-100';

        const iconColor =
          t.type === 'success'
            ? 'text-emerald-600'
            : t.type === 'error'
            ? 'text-red-600'
            : t.type === 'warning'
            ? 'text-amber-600'
            : 'text-blue-600';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl border backdrop-blur-md transition-all animate-slide-up ${borderBg}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1">
              {t.title && <h5 className="font-bold text-xs">{t.title}</h5>}
              <p className="text-xs leading-relaxed opacity-95">{t.message}</p>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
