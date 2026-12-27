import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
        const styles =
          t.type === 'success'
            ? 'bg-emerald-950 text-emerald-50 border-emerald-700/60'
            : t.type === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-700/60'
              : 'bg-navy-900 text-slate-50 border-navy-700';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm backdrop-blur ${styles}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0 opacity-90" />
            <div className="flex-1 leading-snug">{t.message}</div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-60 hover:opacity-100 transition"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
