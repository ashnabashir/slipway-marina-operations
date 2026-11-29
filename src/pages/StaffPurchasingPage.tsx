import { useMemo, useState } from "react";
import {
  deriveReceivingStatus,
  expectedVendorDelivery,
  handoffIssues,
  purchaseIssues,
  purchaseReceiptProgress,
  purchaseSubtotal,
  purchaseTotal,
  unresolvedHandoffItems,
  type ShiftHandoff,
  type VendorPurchase,
} from "../marinaWorkflows";
import { money } from "../domain";
import { useWorkflowStore } from "../workflowStore";
import { Badge, Field, PageHeader, statusTone } from "../ui";
import {
  IssueSummary,
  ProgressMeter,
  SavedStamp,
  Stat,
  WorkflowPanel,
} from "./WorkflowUi";

export function StaffPurchasingPage() {
  const { snapshot, saveHandoff, savePurchase } = useWorkflowStore();
  const [handoff, setHandoff] = useState<ShiftHandoff>(snapshot.handoffs[0]);
  const [purchase, setPurchase] = useState<VendorPurchase>(
    snapshot.purchases[0],
  );
  const [handoffNote, setHandoffNote] = useState("");
  const handoffValidation = handoffIssues(handoff);
  const purchaseValidation = purchaseIssues(purchase, snapshot.vendors);
  const openItems = unresolvedHandoffItems(handoff);
  const selectedVendor = snapshot.vendors.find(
    (vendor) => vendor.id === purchase.vendorId,
  );

  const metrics = useMemo(
    () => ({
      urgent: snapshot.handoffs
        .flatMap((item) => unresolvedHandoffItems(item))
        .filter((item) => item.priority === "urgent").length,
      awaitingAcknowledgement: snapshot.handoffs.filter(
        (item) => item.status === "offered",
      ).length,
      openOrders: snapshot.purchases.filter(
        (item) => !["received", "cancelled"].includes(item.status),
      ).length,
      committed: snapshot.purchases
        .filter((item) => !["draft", "cancelled"].includes(item.status))
        .reduce((sum, item) => sum + purchaseTotal(item), 0),
    }),
    [snapshot],
  );

  function acknowledgeHandoff() {
    const next = {
      ...handoff,
      signedByIncomingAt: new Date().toISOString(),
      status: "accepted" as const,
      items: handoff.items.map((item) =>
        item.acknowledgedAt
          ? item
          : {
              ...item,
              acknowledgedBy: handoff.incomingLead,
              acknowledgedAt: new Date().toISOString(),
            },
      ),
    };
    setHandoff(next);
    saveHandoff(next);
  }

  function resolveItem(id: string) {
    const next = {
      ...handoff,
      items: handoff.items.map((item) =>
        item.id === id
          ? { ...item, resolvedAt: new Date().toISOString() }
          : item,
      ),
    };
    setHandoff(next);
    saveHandoff(next);
  }

  function addHandoffItem() {
    if (!handoffNote.trim()) return;
    const next = {
      ...handoff,
      items: [
        ...handoff.items,
        {
          id: `handoff_item_${Date.now()}`,
          area: "office" as const,
          priority: "routine" as const,
          summary: handoffNote.trim(),
          detail: "",
          owner: handoff.incomingLead,
        },
      ],
    };
    setHandoff(next);
    saveHandoff(next);
    setHandoffNote("");
  }

  function updateReceived(lineId: string, value: number) {
    const next = {
      ...purchase,
      lines: purchase.lines.map((line) =>
        line.id === lineId
          ? {
              ...line,
              receivedQuantity: Math.min(line.quantity, Math.max(0, value)),
            }
          : line,
      ),
    };
    next.status = deriveReceivingStatus(next);
    setPurchase(next);
    savePurchase(next);
  }

  function submitPurchase() {
    if (purchaseValidation.length) return;
    const next = {
      ...purchase,
      submittedAt: new Date().toISOString(),
      status: purchase.approvedBy
        ? ("ordered" as const)
        : ("approval" as const),
    };
    setPurchase(next);
    savePurchase(next);
  }

  return (
    <>
      <PageHeader
        eyebrow="Team continuity"
        title="Shift handoff & vendor purchasing"
        description="Transfer unresolved operational context between shifts and control purchase approvals, receiving, and vendor requirements."
      />
      <div className="workflow-stats">
        <Stat
          label="Urgent handoff items"
          value={metrics.urgent}
          tone={metrics.urgent ? "bad" : "good"}
        />
        <Stat
          label="Awaiting acknowledgement"
          value={metrics.awaitingAcknowledgement}
          tone={metrics.awaitingAcknowledgement ? "warn" : "good"}
        />
        <Stat
          label="Open purchase orders"
          value={metrics.openOrders}
          tone="blue"
        />
        <Stat label="Committed spend" value={money(metrics.committed)} />
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={`${handoff.station} handoff`}
          eyebrow={`${handoff.outgoingLead} → ${handoff.incomingLead}`}
          actions={
            <Badge tone={statusTone(handoff.status)}>{handoff.status}</Badge>
          }
        >
          <div className="workflow-detail-grid">
            <div>
              <span>Shift ended</span>
              <strong>{new Date(handoff.shiftEndedAt).toLocaleString()}</strong>
            </div>
            <div>
              <span>Cash variance</span>
              <strong>{money(handoff.cashDrawerVariance ?? 0)}</strong>
            </div>
            <div>
              <span>Emergency stop</span>
              <strong>
                {handoff.fuelEmergencyStopTested ? "Tested" : "Not checked"}
              </strong>
            </div>
            <div>
              <span>Gates</span>
              <strong>
                {handoff.gatesSecured ? "Secured" : "Check required"}
              </strong>
            </div>
          </div>
          <div className="weather-note">
            <span>Conditions</span>
            <p>{handoff.weatherNote}</p>
          </div>
          <IssueSummary issues={handoffValidation} />
          <div className="button-row">
            <button
              className="button button--primary"
              disabled={handoff.status !== "offered"}
              onClick={acknowledgeHandoff}
            >
              Acknowledge handoff
            </button>
            <SavedStamp at={snapshot.updatedAt} />
          </div>
        </WorkflowPanel>
        <WorkflowPanel
          title="Unresolved shift items"
          eyebrow={`${openItems.length} carried forward`}
        >
          <div className="handoff-items">
            {openItems.map((item) => (
              <article
                key={item.id}
                className={`handoff-item handoff-item--${item.priority}`}
              >
                <header>
                  <Badge
                    tone={
                      item.priority === "urgent"
                        ? "bad"
                        : item.priority === "important"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {item.priority}
                  </Badge>
                  <span>
                    {item.area} · {item.owner}
                  </span>
                </header>
                <h3>{item.summary}</h3>
                <p>{item.detail}</p>
                {item.dueAt && (
                  <time>Due {new Date(item.dueAt).toLocaleString()}</time>
                )}
                <button
                  className="table-action"
                  onClick={() => resolveItem(item.id)}
                >
                  Resolve item
                </button>
              </article>
            ))}
          </div>
          <Field label="Add handoff note">
            <div className="inline-entry">
              <input
                value={handoffNote}
                onChange={(event) => setHandoffNote(event.target.value)}
              />
              <button
                className="button button--ghost"
                disabled={!handoffNote.trim()}
                onClick={addHandoffItem}
              >
                Add
              </button>
            </div>
          </Field>
        </WorkflowPanel>
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={purchase.number}
          eyebrow="Vendor purchase control"
          actions={
            <Badge tone={statusTone(purchase.status)}>{purchase.status}</Badge>
          }
        >
          <div className="form-grid">
            <Field label="Vendor">
              <select
                value={purchase.vendorId}
                onChange={(event) =>
                  setPurchase({ ...purchase, vendorId: event.target.value })
                }
              >
                {snapshot.vendors.map((vendor) => (
                  <option value={vendor.id} key={vendor.id}>
                    {vendor.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Cost center">
              <select
                value={purchase.costCenter}
                onChange={(event) =>
                  setPurchase({
                    ...purchase,
                    costCenter: event.target
                      .value as VendorPurchase["costCenter"],
                  })
                }
              >
                <option value="dock">Dock</option>
                <option value="yard">Yard</option>
                <option value="service">Service</option>
                <option value="fuel">Fuel</option>
                <option value="administration">Administration</option>
              </select>
            </Field>
            <Field label="Needed by">
              <input
                type="date"
                value={purchase.neededAt}
                onChange={(event) =>
                  setPurchase({ ...purchase, neededAt: event.target.value })
                }
              />
            </Field>
            <Field label="Shipping">
              <input
                type="number"
                value={purchase.shipping}
                onChange={(event) =>
                  setPurchase({
                    ...purchase,
                    shipping: Number(event.target.value),
                  })
                }
              />
            </Field>
          </div>
          <div className="purchase-lines">
            <div className="purchase-lines__header">
              <span>Item</span>
              <span>Qty</span>
              <span>Cost</span>
              <span>Received</span>
            </div>
            {purchase.lines.map((line) => (
              <div key={line.id}>
                <span>
                  <strong>{line.description}</strong>
                  <small>{line.sku}</small>
                </span>
                <span>{line.quantity}</span>
                <span>{money(line.unitCost)}</span>
                <input
                  aria-label={`Received ${line.description}`}
                  type="number"
                  min="0"
                  max={line.quantity}
                  value={line.receivedQuantity}
                  onChange={(event) =>
                    updateReceived(line.id, Number(event.target.value))
                  }
                />
              </div>
            ))}
          </div>
          <ProgressMeter
            value={purchaseReceiptProgress(purchase)}
            label="Receiving completion"
          />
          <div className="charge-breakdown">
            <div>
              <span>Subtotal</span>
              <strong>{money(purchaseSubtotal(purchase))}</strong>
            </div>
            <div>
              <span>Shipping</span>
              <strong>{money(purchase.shipping)}</strong>
            </div>
            <div className="charge-breakdown__total">
              <span>Order total</span>
              <strong>{money(purchaseTotal(purchase))}</strong>
            </div>
          </div>
          <IssueSummary issues={purchaseValidation} />
          <button
            className="button button--primary"
            disabled={Boolean(purchaseValidation.length)}
            onClick={submitPurchase}
          >
            Submit purchase
          </button>
        </WorkflowPanel>
        <WorkflowPanel
          title="Vendor profile"
          eyebrow="Approval and delivery terms"
        >
          {selectedVendor && (
            <>
              <div className="vendor-heading">
                <div className="avatar">
                  {selectedVendor.name
                    .split(" ")
                    .map((word) => word[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div>
                  <h3>{selectedVendor.name}</h3>
                  <span>{selectedVendor.category}</span>
                </div>
                <Badge tone={selectedVendor.approved ? "good" : "bad"}>
                  {selectedVendor.approved ? "approved" : "blocked"}
                </Badge>
              </div>
              <dl className="detail-list">
                <div>
                  <dt>Email</dt>
                  <dd>{selectedVendor.email}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{selectedVendor.phone}</dd>
                </div>
                <div>
                  <dt>Payment terms</dt>
                  <dd>Net {selectedVendor.paymentTermsDays}</dd>
                </div>
                <div>
                  <dt>Minimum order</dt>
                  <dd>{money(selectedVendor.minimumOrder)}</dd>
                </div>
                <div>
                  <dt>Expected lead time</dt>
                  <dd>{selectedVendor.leadTimeDays} days</dd>
                </div>
                <div>
                  <dt>Forecast delivery</dt>
                  <dd>
                    {expectedVendorDelivery(purchase, selectedVendor, [
                      "2026-12-25",
                    ])}
                  </dd>
                </div>
                <div>
                  <dt>Insurance on file</dt>
                  <dd>
                    {selectedVendor.insuranceCertificateId
                      ? "Linked"
                      : "Not linked"}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </WorkflowPanel>
      </div>
    </>
  );
}
