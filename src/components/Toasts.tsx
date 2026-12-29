import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '../store/useAppStore.ts';

export function Toasts() {
  const { toasts, dismiss } = useToastStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${
            t.type === 'success'
              ? 'border-emerald-200 bg-white/95 text-[#0A0A0B] dark:border-emerald-900/60 dark:bg-[#0F0F12]/95 dark:text-white'
              : t.type === 'error'
                ? 'border-red-200 bg-white/95 text-[#0A0A0B] dark:border-red-900/60 dark:bg-[#0F0F12]/95 dark:text-white'
                : 'border-neutral-200 bg-white/95 text-[#0A0A0B] dark:border-neutral-800 dark:bg-[#0F0F12]/95 dark:text-white'
          }`}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          ) : t.type === 'error' ? (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#ED4400]" />
          )}
          <span className="flex-1 text-xs font-medium leading-relaxed">{t.text}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
