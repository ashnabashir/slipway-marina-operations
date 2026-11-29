import type { ReactNode } from "react";
import type { ValidationIssue } from "../domain";
import { Badge, Notice } from "../ui";

export function WorkflowPanel({
  title,
  eyebrow,
  actions,
  children,
}: {
  title: string;
  eyebrow: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel workflow-panel">
      <header className="workflow-panel__header">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function IssueSummary({ issues }: { issues: ValidationIssue[] }) {
  if (!issues.length)
    return (
      <Notice tone="success">
        Ready to continue. All required checks pass.
      </Notice>
    );
  return (
    <Notice tone="error">
      <strong>
        {issues.length} blocking check{issues.length === 1 ? "" : "s"}
      </strong>
      <ul className="workflow-issues">
        {issues.map((issue, index) => (
          <li key={`${issue.field}-${index}`}>{issue.message}</li>
        ))}
      </ul>
    </Notice>
  );
}

export function ProgressMeter({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div
      className="workflow-progress"
      aria-live="polite"
    >
      <div>
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="workflow-progress__track">
        <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad" | "blue";
}) {
  return (
    <div className="workflow-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <Badge tone={tone}>{tone === "neutral" ? "live" : tone}</Badge>
    </div>
  );
}

export function SavedStamp({ at }: { at: string }) {
  return (
    <span className="workflow-saved">
      Saved locally{" "}
      {new Date(at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}
    </span>
  );
}
