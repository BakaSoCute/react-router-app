import type { ButtonHTMLAttributes, ReactNode } from "react";
import s from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
export type ButtonSize = "sm" | "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Показать спиннер и заблокировать кнопку. */
  loading?: boolean;
  /** Растянуть на всю ширину контейнера. */
  block?: boolean;
  /** Квадратная кнопка только с иконкой — требует aria-label. */
  iconOnly?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  block = false,
  iconOnly = false,
  icon,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: Props) {
  const classes = [
    s.base,
    s[size],
    s[variant],
    block ? s.block : "",
    iconOnly ? s.iconOnly : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...rest}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <span className={s.spinner} aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
