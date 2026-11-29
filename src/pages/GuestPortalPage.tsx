import { useState } from "react";
import {
  guestArrivalIssues,
  guestReadiness,
  nextPortalStatuses,
  portalRequestIssues,
  type GuestArrival,
  type PortalServiceRequest,
} from "../marinaWorkflows";
import { money } from "../domain";
import { useWorkflowStore } from "../workflowStore";
import { Badge, Field, PageHeader, statusTone } from "../ui";
import {
  IssueSummary,
  ProgressMeter,
  SavedStamp,
  WorkflowPanel,
} from "./WorkflowUi";

export function GuestPortalPage() {
  const { snapshot, saveGuestArrival, saveServiceRequest } = useWorkflowStore();
  const [arrival, setArrival] = useState<GuestArrival>(
    snapshot.guestArrivals[0],
  );
  const [request, setRequest] = useState<PortalServiceRequest>(
    snapshot.serviceRequests[0],
  );
  const [message, setMessage] = useState("");
  const arrivalIssues = guestArrivalIssues(arrival);
  const requestIssues = portalRequestIssues(request);
  const readiness = guestReadiness(arrival);

  function updateChecklist(id: string) {
    const next = {
      ...arrival,
      checklist: arrival.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    };
    setArrival(next);
    saveGuestArrival(next);
  }

  function completeArrival() {
    if (arrivalIssues.length) return;
    const next: GuestArrival = { ...arrival, status: "complete" };
    setArrival(next);
    saveGuestArrival(next);
  }

  function advanceRequest(status: PortalServiceRequest["status"]) {
    const next = { ...request, status };
    if (status === "authorized") next.authorizedAt = new Date().toISOString();
    if (status === "complete") next.completedAt = new Date().toISOString();
    setRequest(next);
    saveServiceRequest(next);
  }

  function sendMessage() {
    if (!message.trim()) return;
    const next = {
      ...request,
      messages: [
        ...request.messages,
        {
          id: `message_${Date.now()}`,
          author: "Harbor office",
          body: message.trim(),
          at: new Date().toISOString(),
          visibility: "customer" as const,
        },
      ],
    };
    setRequest(next);
    saveServiceRequest(next);
    setMessage("");
  }

  return (
    <>
      <PageHeader
        eyebrow="Guest experience"
        title="Arrival & customer portal"
        description="Coordinate transient arrival requirements and keep customer-originated service requests in a visible authorization trail."
      />
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={`${arrival.vessel.name} arrival`}
          eyebrow={`Confirmation ${arrival.confirmation}`}
          actions={
            <Badge tone={statusTone(arrival.status)}>{arrival.status}</Badge>
          }
        >
          <ProgressMeter value={readiness} label="Arrival readiness" />
          <div className="workflow-detail-grid">
            <div>
              <span>Guest</span>
              <strong>{arrival.contact.name}</strong>
            </div>
            <div>
              <span>Stay</span>
              <strong>
                {arrival.arrivalDate}–{arrival.departureDate}
              </strong>
            </div>
            <div>
              <span>ETA</span>
              <strong>{arrival.eta}</strong>
            </div>
            <div>
              <span>Assigned slip</span>
              <strong>{arrival.assignedSlip}</strong>
            </div>
            <div>
              <span>Shore power</span>
              <strong>{arrival.vessel.shorePower}</strong>
            </div>
            <div>
              <span>Balance due</span>
              <strong>{money(arrival.balanceDue)}</strong>
            </div>
          </div>
          <h3>Arrival checklist</h3>
          <div className="check-list">
            {arrival.checklist.map((item) => (
              <label key={item.id}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => updateChecklist(item.id)}
                />
                <span>{item.label}</span>
                {item.required && (
                  <Badge tone={item.done ? "good" : "warn"}>required</Badge>
                )}
              </label>
            ))}
          </div>
          <div className="form-grid">
            <Field label="Insurance confirmed">
              <select
                value={arrival.insuranceConfirmed ? "yes" : "no"}
                onChange={(event) => {
                  const next = {
                    ...arrival,
                    insuranceConfirmed: event.target.value === "yes",
                  };
                  setArrival(next);
                  saveGuestArrival(next);
                }}
              >
                <option value="no">Awaiting evidence</option>
                <option value="yes">Confirmed</option>
              </select>
            </Field>
            <Field label="Accessibility or arrival notes">
              <input
                value={arrival.accessibilityNeeds}
                onChange={(event) =>
                  setArrival({
                    ...arrival,
                    accessibilityNeeds: event.target.value,
                  })
                }
                onBlur={() => saveGuestArrival(arrival)}
              />
            </Field>
          </div>
          <IssueSummary issues={arrivalIssues} />
          <button
            className="button button--primary"
            disabled={Boolean(arrivalIssues.length)}
            onClick={completeArrival}
          >
            Mark guest ready
          </button>
        </WorkflowPanel>
        <WorkflowPanel
          title="Guest contact card"
          eyebrow="Onboarding details"
          actions={<SavedStamp at={snapshot.updatedAt} />}
        >
          <div className="portal-contact">
            <div className="avatar">JL</div>
            <div>
              <strong>{arrival.contact.name}</strong>
              <span>{arrival.contact.email}</span>
              <span>{arrival.contact.phone}</span>
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Emergency contact</dt>
              <dd>
                {arrival.contact.emergencyName} ·{" "}
                {arrival.contact.emergencyPhone}
              </dd>
            </div>
            <div>
              <dt>Home port</dt>
              <dd>{arrival.vessel.homePort}</dd>
            </div>
            <div>
              <dt>Registration</dt>
              <dd>{arrival.vessel.registration}</dd>
            </div>
            <div>
              <dt>Vessel size</dt>
              <dd>
                {arrival.vessel.lengthFeet}′ × {arrival.vessel.beamFeet}′ ·
                draft {arrival.vessel.draftFeet}′
              </dd>
            </div>
            <div>
              <dt>Vehicle</dt>
              <dd>{arrival.vehiclePlate || "Not provided"}</dd>
            </div>
            <div>
              <dt>Pets</dt>
              <dd>{arrival.petCount}</dd>
            </div>
          </dl>
        </WorkflowPanel>
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={request.subject}
          eyebrow={`Portal request · ${request.vesselName}`}
          actions={
            <Badge tone={statusTone(request.status)}>{request.status}</Badge>
          }
        >
          <p className="workflow-description">{request.description}</p>
          <div className="workflow-detail-grid">
            <div>
              <span>Category</span>
              <strong>{request.category}</strong>
            </div>
            <div>
              <span>Preferred window</span>
              <strong>
                {request.preferredStart}–{request.preferredEnd}
              </strong>
            </div>
            <div>
              <span>Boarding permission</span>
              <strong>
                {request.permissionToBoard ? "Granted" : "Not granted"}
              </strong>
            </div>
            <div>
              <span>Spending limit</span>
              <strong>{money(request.spendingLimit)}</strong>
            </div>
            <div>
              <span>Estimate</span>
              <strong>
                {request.estimateAmount
                  ? money(request.estimateAmount)
                  : "Pending"}
              </strong>
            </div>
            <div>
              <span>Assigned team</span>
              <strong>{request.assignedTeam ?? "Unassigned"}</strong>
            </div>
          </div>
          <IssueSummary issues={requestIssues} />
          <div className="button-row">
            {nextPortalStatuses(request).map((status) => (
              <button
                key={status}
                className={
                  status === "cancelled"
                    ? "button button--ghost"
                    : "button button--primary"
                }
                disabled={
                  Boolean(requestIssues.length) && status !== "cancelled"
                }
                onClick={() => advanceRequest(status)}
              >
                Move to {status}
              </button>
            ))}
          </div>
        </WorkflowPanel>
        <WorkflowPanel
          title="Customer conversation"
          eyebrow="Portal-visible timeline"
        >
          <div className="message-thread">
            {request.messages
              .filter((item) => item.visibility === "customer")
              .map((item) => (
                <article key={item.id}>
                  <header>
                    <strong>{item.author}</strong>
                    <time>{new Date(item.at).toLocaleString()}</time>
                  </header>
                  <p>{item.body}</p>
                </article>
              ))}
          </div>
          <Field label="Reply to customer">
            <textarea
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>
          <button
            className="button button--primary"
            disabled={!message.trim()}
            onClick={sendMessage}
          >
            Send portal reply
          </button>
          <div className="attachment-list">
            {request.attachments.map((attachment) => (
              <span key={attachment}>↳ {attachment}</span>
            ))}
          </div>
        </WorkflowPanel>
      </div>
    </>
  );
}
