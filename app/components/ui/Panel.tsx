import type { ReactNode } from "react";
import s from "./Panel.module.css";

type Props = {
  title: ReactNode;
  /** Поясняющий текст под заголовком. */
  description?: ReactNode;
  /** Кнопки в правом верхнем углу панели. */
  actions?: ReactNode;
  /** Уровень заголовка; по умолчанию h2. */
  as?: "h2" | "h3";
  id?: string;
  className?: string;
  children?: ReactNode;
};

export function Panel({
  title,
  description,
  actions,
  as: Heading = "h2",
  id,
  className,
  children,
}: Props) {
  const labelId = id ? `${id}-title` : undefined;

  return (
    <section
      id={id}
      className={className ? `${s.panel} ${className}` : s.panel}
      aria-labelledby={labelId}
    >
      <div className={s.header}>
        <div className={s.headings}>
          <Heading id={labelId} className={s.title}>
            {title}
          </Heading>
          {description ? <p className={s.description}>{description}</p> : null}
        </div>
        {actions ? <div className={s.actions}>{actions}</div> : null}
      </div>
      {children ? <div className={s.body}>{children}</div> : null}
    </section>
  );
}

export const panelStyles = s;
