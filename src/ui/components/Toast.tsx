'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Tone = 'info' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
  action?: ToastAction;
}

interface ToastContextValue {
  /** `action` adds a button (e.g. Retry); using it also dismisses the toast. */
  show: (message: string, tone?: Tone, action?: ToastAction) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VISIBLE_MS = 5000;

/**
 * Short messages above the bottom navigation. The live region is always in the page, so
 * screen readers announce each message; every toast can also be dismissed by hand.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((all) => all.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const show = useCallback(
    (message: string, tone: Tone = 'info', action?: ToastAction) => {
      const id = nextId.current++;
      setToasts((all) => [...all.slice(-2), action ? { id, message, tone, action } : { id, message, tone }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), VISIBLE_MS),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 lg:bottom-6 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`fl-card fl-rise pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-control py-1 pl-4 pr-1 text-fg ${
              t.tone === 'error' ? 'border-danger' : ''
            }`}
          >
            <p className="min-w-0 flex-1 py-2">{t.message}</p>
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  dismiss(t.id);
                  t.action?.onClick();
                }}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-control px-3 font-semibold text-accent underline underline-offset-4"
              >
                {t.action.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control text-muted"
              aria-label="Dismiss message"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast() must be used inside <ToastProvider>.');
  return context;
}
