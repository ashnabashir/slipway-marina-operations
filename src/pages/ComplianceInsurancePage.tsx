import { useMemo, useState } from "react";
import {
  certificateRenewalQueue,
  certificateIssues,
  certificateStatus,
  environmentalEventIssues,
  obligationStatus,
  type EnvironmentalEvent,
  type InsuranceCertificate,
} from "../marinaWorkflows";
import { money } from "../domain";
import { useWorkflowStore } from "../workflowStore";
import { Badge, EmptyState, Field, PageHeader } from "../ui";
import { IssueSummary, SavedStamp, Stat, WorkflowPanel } from "./WorkflowUi";

const today = "2026-11-29";

function evidenceTone(
  status: string,
): "good" | "warn" | "bad" | "blue" | "neutral" {
  if (status === "verified") return "good";
  if (status === "submitted") return "blue";
  if (status === "expired" || status === "rejected") return "bad";
  return "warn";
}

export function ComplianceInsurancePage() {
  const { snapshot, saveEnvironmentalEvent, saveCertificate } =
    useWorkflowStore();
  const [eventDraft, setEventDraft] = useState<EnvironmentalEvent>({
    id: `environment_${Date.now()}`,
    occurredAt: "2026-11-29T12:00",
    location: "",
    category: "spill",
    material: "",
    estimatedQuantity: 0,
    unit: "unknown",
    notifications: [],
    actions: [],
    status: "observed",
  });
  const [action, setAction] = useState("");
  const [selectedCertificateId, setSelectedCertificateId] = useState(
    snapshot.certificates[0]?.id ?? "",
  );
  const selectedCertificate = snapshot.certificates.find(
    (item) => item.id === selectedCertificateId,
  );
  const [certificateDraft, setCertificateDraft] =
    useState<InsuranceCertificate>(selectedCertificate!);
  const eventIssues = environmentalEventIssues(eventDraft);
  const certIssues = certificateIssues(certificateDraft, today);
  const renewalQueue = certificateRenewalQueue(snapshot.certificates, today);

  const metrics = useMemo(() => {
    const statuses = snapshot.obligations.map((item) =>
      obligationStatus(item, today),
    );
    const certificateStatuses = snapshot.certificates.map((item) =>
      certificateStatus(item, today),
    );
    return {
      obligationsDue: statuses.filter(
        (status) => status === "missing" || status === "expired",
      ).length,
      evidenceReview: statuses.filter((status) => status === "submitted")
        .length,
      certificateExceptions: certificateStatuses.filter(
        (status) => status !== "verified",
      ).length,
      openEvents: snapshot.environmentalEvents.filter(
        (item) => item.status !== "closed",
      ).length,
    };
  }, [snapshot]);

  function addAction() {
    if (!action.trim()) return;
    setEventDraft({
      ...eventDraft,
      actions: [...eventDraft.actions, action.trim()],
    });
    setAction("");
  }

  function saveEvent() {
    if (eventIssues.length) return;
    saveEnvironmentalEvent({
      ...eventDraft,
      occurredAt: new Date(eventDraft.occurredAt).toISOString(),
      status:
        eventDraft.status === "observed" && eventDraft.actions.length
          ? "contained"
          : eventDraft.status,
    });
    setEventDraft({
      ...eventDraft,
      id: `environment_${Date.now()}`,
      location: "",
      material: "",
      estimatedQuantity: 0,
      actions: [],
      notifications: [],
      status: "observed",
    });
  }

  function chooseCertificate(id: string) {
    setSelectedCertificateId(id);
    const certificate = snapshot.certificates.find((item) => item.id === id);
    if (certificate) setCertificateDraft(certificate);
  }

  function verifyCertificate() {
    if (certIssues.length) return;
    const next = {
      ...certificateDraft,
      status: "verified" as const,
      verifiedBy: "Harbor office",
      verifiedAt: new Date().toISOString(),
      rejectionReason: undefined,
    };
    setCertificateDraft(next);
    saveCertificate(next);
  }

  return (
    <>
      <PageHeader
        eyebrow="Risk and evidence"
        title="Environmental & insurance compliance"
        description="Track permit obligations, document environmental response, and verify customer and vendor insurance against marina requirements."
      />
      <div className="workflow-stats">
        <Stat
          label="Obligations needing evidence"
          value={metrics.obligationsDue}
          tone={metrics.obligationsDue ? "warn" : "good"}
        />
        <Stat
          label="Evidence in review"
          value={metrics.evidenceReview}
          tone="blue"
        />
        <Stat
          label="Certificate exceptions"
          value={metrics.certificateExceptions}
          tone={metrics.certificateExceptions ? "warn" : "good"}
        />
        <Stat
          label="Open environmental events"
          value={metrics.openEvents}
          tone={metrics.openEvents ? "bad" : "good"}
        />
      </div>
      <WorkflowPanel
        title="Compliance calendar"
        eyebrow="Due dates and evidence"
        actions={<SavedStamp at={snapshot.updatedAt} />}
      >
        <div className="compliance-board">
          {snapshot.obligations.map((obligation) => {
            const status = obligationStatus(obligation, today);
            return (
              <article key={obligation.id}>
                <header>
                  <Badge tone={evidenceTone(status)}>{status}</Badge>
                  <time>{obligation.dueAt}</time>
                </header>
                <h3>{obligation.title}</h3>
                <p>
                  {obligation.authority} · permit {obligation.permitNumber}
                </p>
                <dl>
                  <div>
                    <dt>Owner</dt>
                    <dd>{obligation.owner}</dd>
                  </div>
                  <div>
                    <dt>Cadence</dt>
                    <dd>Every {obligation.cadenceDays} days</dd>
                  </div>
                </dl>
                <div className="evidence-chips">
                  {obligation.evidenceRequired.map((evidence) => (
                    <span
                      className={
                        obligation.evidenceReceived.includes(evidence)
                          ? "evidence-chip evidence-chip--done"
                          : "evidence-chip"
                      }
                      key={evidence}
                    >
                      {obligation.evidenceReceived.includes(evidence)
                        ? "✓"
                        : "○"}{" "}
                      {evidence}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </WorkflowPanel>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title="Record environmental event"
          eyebrow="Structured response log"
        >
          <div className="form-grid">
            <Field label="Occurred at">
              <input
                type="datetime-local"
                value={eventDraft.occurredAt.slice(0, 16)}
                onChange={(event) =>
                  setEventDraft({
                    ...eventDraft,
                    occurredAt: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Category">
              <select
                value={eventDraft.category}
                onChange={(event) =>
                  setEventDraft({
                    ...eventDraft,
                    category: event.target
                      .value as EnvironmentalEvent["category"],
                  })
                }
              >
                <option value="spill">Spill</option>
                <option value="sheen">Sheen</option>
                <option value="discharge">Discharge</option>
                <option value="wildlife">Wildlife</option>
                <option value="waste">Waste</option>
              </select>
            </Field>
            <Field label="Location">
              <input
                value={eventDraft.location}
                onChange={(event) =>
                  setEventDraft({ ...eventDraft, location: event.target.value })
                }
              />
            </Field>
            <Field label="Material or observation">
              <input
                value={eventDraft.material}
                onChange={(event) =>
                  setEventDraft({ ...eventDraft, material: event.target.value })
                }
              />
            </Field>
            <Field label="Estimated quantity">
              <input
                type="number"
                min="0"
                value={eventDraft.estimatedQuantity}
                onChange={(event) =>
                  setEventDraft({
                    ...eventDraft,
                    estimatedQuantity: Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label="Unit">
              <select
                value={eventDraft.unit}
                onChange={(event) =>
                  setEventDraft({
                    ...eventDraft,
                    unit: event.target.value as EnvironmentalEvent["unit"],
                  })
                }
              >
                <option value="unknown">Unknown</option>
                <option value="gallon">Gallon</option>
                <option value="quart">Quart</option>
                <option value="pound">Pound</option>
              </select>
            </Field>
          </div>
          <Field label="Response action">
            <div className="inline-entry">
              <input
                value={action}
                onChange={(event) => setAction(event.target.value)}
              />
              <button className="button button--ghost" onClick={addAction}>
                Add
              </button>
            </div>
          </Field>
          <ol className="action-log">
            {eventDraft.actions.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ol>
          <IssueSummary issues={eventIssues} />
          <button
            className="button button--primary"
            disabled={Boolean(eventIssues.length)}
            onClick={saveEvent}
          >
            Save response record
          </button>
        </WorkflowPanel>
        <WorkflowPanel
          title="Environmental event log"
          eyebrow="Local incident history"
        >
          {snapshot.environmentalEvents.length ? (
            <div className="workflow-list">
              {snapshot.environmentalEvents.map((event) => (
                <div className="workflow-list__row" key={event.id}>
                  <div>
                    <strong>
                      {event.category} · {event.location}
                    </strong>
                    <span>
                      {event.material} · {event.actions.length} response actions
                    </span>
                  </div>
                  <Badge tone={event.status === "closed" ? "good" : "warn"}>
                    {event.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No environmental events">
              Validated response records will appear here.
            </EmptyState>
          )}
        </WorkflowPanel>
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title="Certificate register"
          eyebrow="Customer and vendor coverage"
        >
          <div className="workflow-list">
            {snapshot.certificates.map((certificate) => {
              const status = certificateStatus(certificate, today);
              return (
                <button
                  key={certificate.id}
                  className={
                    certificate.id === selectedCertificateId
                      ? "workflow-list__row workflow-list__row--active"
                      : "workflow-list__row"
                  }
                  onClick={() => chooseCertificate(certificate.id)}
                >
                  <div>
                    <strong>{certificate.holderName}</strong>
                    <span>
                      {certificate.policyType} · expires {certificate.expiresAt}
                    </span>
                  </div>
                  <Badge tone={evidenceTone(status)}>{status}</Badge>
                </button>
              );
            })}
          </div>
        </WorkflowPanel>
        <WorkflowPanel
          title="Coverage verification"
          eyebrow={certificateDraft.policyNumber}
        >
          <div className="form-grid">
            <Field label="Carrier">
              <input
                value={certificateDraft.carrier}
                onChange={(event) =>
                  setCertificateDraft({
                    ...certificateDraft,
                    carrier: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Expiration">
              <input
                type="date"
                value={certificateDraft.expiresAt}
                onChange={(event) =>
                  setCertificateDraft({
                    ...certificateDraft,
                    expiresAt: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Liability limit">
              <input
                type="number"
                value={certificateDraft.liabilityLimit}
                onChange={(event) =>
                  setCertificateDraft({
                    ...certificateDraft,
                    liabilityLimit: Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label="Required limit">
              <input
                type="number"
                value={certificateDraft.requiredLimit}
                onChange={(event) =>
                  setCertificateDraft({
                    ...certificateDraft,
                    requiredLimit: Number(event.target.value),
                  })
                }
              />
            </Field>
          </div>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={certificateDraft.additionalInsured}
              onChange={(event) =>
                setCertificateDraft({
                  ...certificateDraft,
                  additionalInsured: event.target.checked,
                })
              }
            />
            <span>Marina named as additional insured</span>
          </label>
          <div className="coverage-comparison">
            <span>Coverage margin</span>
            <strong>
              {money(
                certificateDraft.liabilityLimit -
                  certificateDraft.requiredLimit,
              )}
            </strong>
          </div>
          <IssueSummary issues={certIssues} />
          <button
            className="button button--primary"
            disabled={Boolean(certIssues.length)}
            onClick={verifyCertificate}
          >
            Verify certificate
          </button>
        </WorkflowPanel>
      </div>
      <WorkflowPanel
        title="Renewal action queue"
        eyebrow="Certificate expiry workflow"
      >
        {renewalQueue.length ? (
          <div className="renewal-queue">
            {renewalQueue.map((task) => (
              <article key={task.certificateId}>
                <Badge
                  tone={
                    task.urgency === "expired" || task.blocksOperations
                      ? "bad"
                      : task.urgency === "escalate"
                        ? "warn"
                        : "blue"
                  }
                >
                  {task.urgency}
                </Badge>
                <div>
                  <strong>{task.holderName}</strong>
                  <span>
                    {task.policyType} · expires {task.expiresAt}
                  </span>
                  <p>{task.nextAction}</p>
                </div>
                <output>
                  {task.daysRemaining < 0
                    ? `${Math.abs(task.daysRemaining)}d overdue`
                    : `${task.daysRemaining}d left`}
                </output>
                {task.blocksOperations && (
                  <Badge tone="bad">blocks operations</Badge>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No renewals due">
            All certificates are outside the renewal window.
          </EmptyState>
        )}
      </WorkflowPanel>
    </>
  );
}
