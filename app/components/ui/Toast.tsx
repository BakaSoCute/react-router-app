import React, { createContext, useContext, useCallback, useState, useRef, useEffect, type ReactNode } from "react";
import s from "./Toast.module.css";

/* ---- Toast type / context ---- */

export type ToastTone = "success" | "error" | "info";

type ToastItem = {
  id: number;
  message: ReactNode;
  tone: ToastTone;
  /** Duration in ms; 0 = must be dismissed manually. */
  duration: number;
  exiting: boolean;
};

let nextId = 1;

type ToastFn = (message: ReactNode, tone?: ToastTone, duration?: number) => void;

const ToastCtx = createContext<ToastFn>(() => {});

export function useToast(): ToastFn {
  return useContext(ToastCtx);
}

/* ---- Provider ---- */

const DEFAULT_DURATION = 4500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 250);
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback(
    (message: ReactNode, tone: ToastTone = "info", duration = DEFAULT_DURATION) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { id, message, tone, duration, exiting: false }]);

      if (duration > 0) {
        const timer = setTimeout(() => remove(id), duration);
        timers.current.set(id, timer);
      }
    },
    [remove],
  );

  useEffect(() => {
    return () => {
      timers.current.forEach((t) => clearTimeout(t));
      timers.current.clear();
    };
  }, []);

  const ICON = {
    success: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={s.toastIcon}>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    error: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={s.toastIcon}>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7.5v5M12 16h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
    info: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={s.toastIcon}>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 11v5M12 8h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  };

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      {toasts.length > 0 && (
        <div className={s.toastRegion} aria-live="polite" aria-relevant="additions removals">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={[
                s.toast,
                t.tone === "success" ? s.toastSuccess : t.tone === "error" ? s.toastError : s.toastInfo,
                t.exiting ? s.toastOut : "",
              ]
                .filter(Boolean)
                .join(" ")}
              role="status"
            >
              {ICON[t.tone]}
              <span className={s.toastBody}>{t.message}</span>
              <button
                type="button"
                className={s.toastClose}
                aria-label="Закрыть"
                onClick={() => remove(t.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastCtx.Provider>
  );
}