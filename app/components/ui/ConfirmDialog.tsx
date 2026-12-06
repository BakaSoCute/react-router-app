import React, { useEffect, useRef, useCallback, type ReactNode } from "react";
import { Button } from "./Button";
import s from "./ConfirmDialog.module.css";

export type ConfirmOptions = {
  title: ReactNode;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

type ResolveFn = (confirmed: boolean) => void;
let activeResolve: ResolveFn | null = null;

export function useConfirm() {
  const resolveRef = useRef(activeResolve);

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    if (activeResolve) {
      activeResolve(false);
    }
    const cfg: ConfirmOptions = {
      ...opts,
      confirmLabel: opts.confirmLabel ?? "Да",
      cancelLabel: opts.cancelLabel ?? "Отмена",
    };
    const event = new CustomEvent("tsundere-confirm", { detail: cfg });
    window.dispatchEvent(event);
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      activeResolve = resolve;
    });
  }, []);

  return confirm;
}

export function ConfirmDialog() {
  const [state, setState] = React.useState<ConfirmOptions | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const cfg = (e as CustomEvent<ConfirmOptions>).detail;
      setState(cfg);
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeResolve) {
        activeResolve(false);
        activeResolve = null;
        setState(null);
      }
    };
    window.addEventListener("tsundere-confirm", handler);
    window.addEventListener("keydown", keyHandler);
    return () => {
      window.removeEventListener("tsundere-confirm", handler);
      window.removeEventListener("keydown", keyHandler);
    };
  }, []);

  if (!state) return null;

  const handleConfirm = () => {
    if (activeResolve) {
      activeResolve(true);
      activeResolve = null;
    }
    setState(null);
  };

  const handleCancel = () => {
    if (activeResolve) {
      activeResolve(false);
      activeResolve = null;
    }
    setState(null);
  };

  return (
    <div
      className={s.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onClick={(e) => { if (e.target === e.currentTarget) handleCancel(); }}
    >
      <div className={s.dialog} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); handleCancel(); } }}>
        <p id="confirm-title" className={s.title}>{state.title}</p>
        <p id="confirm-message" className={s.message}>{state.message}</p>
        <div className={s.actions}>
          <Button variant="ghost" size="md" onClick={handleCancel}>
            {state.cancelLabel}
          </Button>
          <Button
            variant={state.danger ? "danger" : "primary"}
            size="md"
            onClick={handleConfirm}
            autoFocus
          >
            {state.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}