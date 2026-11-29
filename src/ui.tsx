import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?:
    | "neutral"
    | "good"
    | "warn"
    | "bad"
    | "blue";
}) {
  return (
    <span
      className={`badge badge--${tone}`}
    >
      {children}
    </span>
  );
}

export function statusTone(
  status: string,
):
  | "neutral"
  | "good"
  | "warn"
  | "bad"
  | "blue" {
  if (
    [
      "available",
      "paid",
      "complete",
      "checked-in",
      "booked",
    ].includes(status)
  )
    return "good";
  if (
    [
      "overdue",
      "urgent",
      "cancelled",
    ].includes(status)
  )
    return "bad";
  if (
    [
      "maintenance",
      "waiting-parts",
      "partial",
      "offered",
      "high",
    ].includes(status)
  )
    return "warn";
  if (
    [
      "confirmed",
      "in-progress",
      "sent",
      "scheduled",
      "reserved",
    ].includes(status)
  )
    return "blue";
  return "neutral";
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <div
        className="empty__icon"
        aria-hidden="true"
      >
        ⌁
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function Skeleton({
  rows = 4,
}: {
  rows?: number;
}) {
  return (
    <div
      className="skeleton"
      role="status"
      aria-label="Loading content"
    >
      {Array.from(
        { length: rows },
        (_, index) => (
          <div
            className="skeleton__row"
            key={index}
          />
        ),
      )}
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref =
    useRef<HTMLDivElement>(
      null,
    );
  useEffect(() => {
    const previous =
      document.activeElement as HTMLElement | null;
    ref.current
      ?.querySelector<HTMLElement>(
        "input, select, button, textarea",
      )
      ?.focus();
    const close = (
      event: KeyboardEvent,
    ) =>
      event.key ===
        "Escape" &&
      onClose();
    document.addEventListener(
      "keydown",
      close,
    );
    return () => {
      document.removeEventListener(
        "keydown",
        close,
      );
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(
        event,
      ) =>
        event.target ===
          event.currentTarget &&
        onClose()
      }
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={ref}
      >
        <header className="modal__header">
          <h2 id="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={
              onClose
            }
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field__label">
        {label}
      </span>
      {children}
      {hint && (
        <span className="field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span
          className="field__error"
          role="alert"
        >
          {error}
        </span>
      )}
    </label>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <span className="eyebrow">
          {eyebrow}
        </span>
        <h1>{title}</h1>
        <p>
          {description}
        </p>
      </div>
      {actions && (
        <div className="page-header__actions">
          {actions}
        </div>
      )}
    </header>
  );
}

export function Metric({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone?:
    | "coral"
    | "mint"
    | "blue"
    | "gold";
}) {
  return (
    <article
      className={`metric ${tone ? `metric--${tone}` : ""}`}
    >
      <span className="metric__label">
        {label}
      </span>
      <strong>
        {value}
      </strong>
      <small>
        {detail}
      </small>
    </article>
  );
}

export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?:
    | "info"
    | "error"
    | "success";
}) {
  return (
    <div
      className={`notice notice--${tone}`}
      role={
        tone === "error"
          ? "alert"
          : "status"
      }
    >
      {children}
    </div>
  );
}
