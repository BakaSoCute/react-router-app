import type { ReactNode } from "react";
import s from "./Feedback.module.css";

/* ------------------------------------------------------------------ Badge */

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const BADGE_TONE: Record<BadgeTone, string> = {
  neutral: s.badgeNeutral,
  accent: s.badgeAccent,
  success: s.badgeSuccess,
  warning: s.badgeWarning,
  danger: s.badgeDanger,
  info: s.badgeInfo,
};

export function Badge({
  tone = "neutral",
  dot = false,
  pulse = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  /** Показать цветную точку-индикатор слева. */
  dot?: boolean;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={[s.badge, BADGE_TONE[tone], className ?? ""].filter(Boolean).join(" ")}>
      {dot ? <span className={pulse ? `${s.dot} ${s.dotPulse}` : s.dot} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Alert */

export type AlertTone = "info" | "success" | "warning" | "danger";

const ALERT_TONE: Record<AlertTone, string> = {
  info: s.alertInfo,
  success: s.alertSuccess,
  warning: s.alertWarning,
  danger: s.alertDanger,
};

const ALERT_ICON: Record<AlertTone, ReactNode> = {
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 11v5M12 8h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  warning: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4l8.5 15h-17L12 4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  danger: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5v5M12 16h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
};

export function Alert({
  tone = "info",
  title,
  actions,
  /** role="alert" для ошибок, "status" для остального. */
  live,
  className,
  children,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  actions?: ReactNode;
  live?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const role = live ? (tone === "danger" ? "alert" : "status") : undefined;

  return (
    <div className={[s.alert, ALERT_TONE[tone], className ?? ""].filter(Boolean).join(" ")} role={role}>
      <span className={s.alertIcon}>{ALERT_ICON[tone]}</span>
      <div className={s.alertBody}>
        {title ? <p className={s.alertTitle}>{title}</p> : null}
        {children ? <p className={s.alertText}>{children}</p> : null}
        {actions ? <div className={s.alertActions}>{actions}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Code */

export function Code({ children, className }: { children: ReactNode; className?: string }) {
  return <code className={className ? `${s.code} ${className}` : s.code}>{children}</code>;
}

/* ------------------------------------------------------------- EmptyState */

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={s.empty}>
      {icon ? <span className={s.emptyIcon}>{icon}</span> : null}
      <p className={s.emptyTitle}>{title}</p>
      {children ? <p className={s.emptyText}>{children}</p> : null}
      {action}
    </div>
  );
}

export const feedbackStyles = s;
