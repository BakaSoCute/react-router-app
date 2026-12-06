import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import s from "./Field.module.css";

/* ------------------------------------------------------------------ Field */

type FieldProps = {
  label: ReactNode;
  /** id контрола внутри; если не передан — генерируется. */
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  /** Счётчик символов, например "120 / 400". */
  counter?: { current: number; max: number };
  className?: string;
  children: ReactNode;
};

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  counter,
  className,
  children,
}: FieldProps) {
  const over = counter ? counter.current > counter.max : false;

  return (
    <div className={className ? `${s.field} ${className}` : s.field}>
      <div className={s.labelRow}>
        <label className={s.label} htmlFor={htmlFor}>
          {label}
          {required ? (
            <span className={s.required} aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {counter ? (
          <span className={over ? `${s.counter} ${s.counterOver}` : s.counter}>
            {counter.current} / {counter.max}
          </span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={s.hint}>{hint}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Input */

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export function Input({ invalid, className, ...rest }: InputProps) {
  return (
    <input
      {...rest}
      aria-invalid={invalid || undefined}
      className={[s.control, invalid ? s.invalid : "", className ?? ""].filter(Boolean).join(" ")}
    />
  );
}

/* --------------------------------------------------------------- Textarea */

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
  mono?: boolean;
};

export function Textarea({ invalid, mono, className, ...rest }: TextareaProps) {
  return (
    <textarea
      {...rest}
      aria-invalid={invalid || undefined}
      className={[s.control, s.textarea, mono ? s.mono : "", invalid ? s.invalid : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

/* ----------------------------------------------------------------- Select */

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean };

export function Select({ invalid, className, children, ...rest }: SelectProps) {
  return (
    <select
      {...rest}
      aria-invalid={invalid || undefined}
      className={[s.control, s.select, invalid ? s.invalid : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </select>
  );
}

/* ----------------------------------------------------------------- Switch */

type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  /** Доступное имя, если видимого label нет. */
  "aria-label"?: string;
  disabled?: boolean;
  id?: string;
};

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  id,
  "aria-label": ariaLabel,
}: SwitchProps) {
  const generated = useId();
  const inputId = id ?? generated;

  return (
    <label className={s.switch} htmlFor={inputId}>
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={s.switchTrack} aria-hidden="true">
        <span className={s.switchThumb} />
      </span>
      {label ? <span className={s.switchLabel}>{label}</span> : null}
    </label>
  );
}

/* --------------------------------------------------------------- Checkbox */

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  disabled?: boolean;
  id?: string;
};

export function Checkbox({ checked, onChange, label, disabled, id }: CheckboxProps) {
  const generated = useId();
  const inputId = id ?? generated;

  return (
    <label className={s.checkbox} htmlFor={inputId}>
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

/* ------------------------------------------------------------- FieldGroup */

export function FieldGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `${s.grid} ${className}` : s.grid}>{children}</div>;
}

export const fieldStyles = s;
