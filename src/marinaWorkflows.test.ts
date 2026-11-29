import { describe, expect, it } from "vitest";
import {
  calculateUtilityCharge,
  certificateIssues,
  deriveReceivingStatus,
  environmentalEventIssues,
  guestArrivalIssues,
  guestReadiness,
  handoffIssues,
  initialWorkflowSnapshot,
  meterCycleIssues,
  nextPortalStatuses,
  portalRequestIssues,
  purchaseIssues,
  purchaseTotal,
  rankYardBays,
} from "./marinaWorkflows";
import {
  deriveCorrectiveWork,
  initialDockReadiness,
  observationIssues,
  roundCompletion,
  stormReadiness,
  triggerActivated,
} from "./dockReadiness";

describe("marina workflow domain", () => {
  it("ranks only compatible open yard bays", () => {
    const snapshot = structuredClone(initialWorkflowSnapshot);
    const ranked = rankYardBays(snapshot.haulOutJobs[0], snapshot.yardBays);
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].fitScore).toBeGreaterThan(0);
    expect(
      ranked.every(
        (candidate) => candidate.jobId === snapshot.haulOutJobs[0].id,
      ),
    ).toBe(true);
  });

  it("requires complete transient onboarding", () => {
    const arrival = structuredClone(initialWorkflowSnapshot.guestArrivals[0]);
    expect(guestArrivalIssues(arrival).map((issue) => issue.field)).toContain(
      "insuranceConfirmed",
    );
    expect(guestReadiness(arrival)).toBeLessThan(100);
    arrival.insuranceConfirmed = true;
    arrival.checklist = arrival.checklist.map((item) => ({
      ...item,
      done: true,
    }));
    expect(guestArrivalIssues(arrival)).toEqual([]);
    expect(guestReadiness(arrival)).toBe(100);
  });

  it("calculates evidenced utility charges", () => {
    const cycle = initialWorkflowSnapshot.meterCycles[0];
    expect(meterCycleIssues(cycle)).toEqual([]);
    const charge = calculateUtilityCharge(cycle, {
      id: "tariff",
      utility: "electric",
      unit: "kWh",
      unitRate: 0.25,
      serviceFee: 5,
      taxRate: 0.1,
      minimumCharge: 10,
      effectiveAt: "2026-01-01",
    });
    expect(charge.usage).toBeCloseTo(57.6);
    expect(charge.total).toBeCloseTo(21.34);
    expect(charge.estimated).toBe(false);
  });

  it("validates environmental reporting rules", () => {
    const issues = environmentalEventIssues({
      id: "event",
      occurredAt: "2026-11-29T12:00:00Z",
      location: "Fuel dock",
      category: "spill",
      material: "diesel",
      estimatedQuantity: 2,
      unit: "gallon",
      notifications: [],
      actions: ["Deployed absorbent boom"],
      status: "reported",
    });
    expect(issues.map((issue) => issue.field)).toContain("notifications");
  });

  it("checks certificate limits and additional insured", () => {
    const certificate = structuredClone(
      initialWorkflowSnapshot.certificates[0],
    );
    certificate.liabilityLimit = 100;
    certificate.additionalInsured = false;
    const fields = certificateIssues(certificate, "2026-11-29").map(
      (issue) => issue.field,
    );
    expect(fields).toContain("liabilityLimit");
    expect(fields).toContain("additionalInsured");
  });

  it("requires incoming acknowledgement on accepted handoff", () => {
    const handoff = structuredClone(initialWorkflowSnapshot.handoffs[0]);
    handoff.status = "accepted";
    expect(handoffIssues(handoff).map((issue) => issue.field)).toContain(
      "signedByIncomingAt",
    );
  });

  it("enforces vendor purchase approval and derives receiving", () => {
    const purchase = structuredClone(initialWorkflowSnapshot.purchases[0]);
    expect(purchaseTotal(purchase)).toBeGreaterThan(400);
    expect(purchaseIssues(purchase, initialWorkflowSnapshot.vendors)).toEqual(
      [],
    );
    expect(deriveReceivingStatus(purchase)).toBe("partial");
    purchase.lines = purchase.lines.map((line) => ({
      ...line,
      receivedQuantity: line.quantity,
    }));
    expect(deriveReceivingStatus(purchase)).toBe("received");
  });

  it("limits customer portal state transitions", () => {
    const request = initialWorkflowSnapshot.serviceRequests[0];
    expect(portalRequestIssues(request)).toEqual([]);
    expect(nextPortalStatuses(request)).toEqual(["authorized", "cancelled"]);
    expect(nextPortalStatuses({ ...request, status: "complete" })).toEqual([]);
  });
});

describe("dock readiness domain", () => {
  it("tracks inspection completion", () => {
    const round = initialDockReadiness.rounds[0];
    expect(roundCompletion(round)).toBe(25);
  });

  it("requires controls and evidence for unsafe observations", () => {
    const observation = {
      id: "unsafe_observation",
      assetId: initialDockReadiness.assets[0].id,
      observedAt: "2026-11-29T12:00:00Z",
      condition: "unsafe" as const,
      note: "Pedestal housing is open and conductors are visible.",
    };
    const fields = observationIssues(
      observation,
      initialDockReadiness.assets,
    ).map((issue) => issue.field);
    expect(fields).toEqual(["immediateControl", "photoReference"]);
    const work = deriveCorrectiveWork(
      {
        ...observation,
        immediateControl: "Breaker opened and pedestal barricaded.",
        photoReference: "unsafe.jpg",
      },
      initialDockReadiness.assets[0],
    );
    expect(work?.priority).toBe("immediate");
    expect(work?.isolated).toBe(true);
  });

  it("derives heavy-weather triggers and readiness", () => {
    const plan = initialDockReadiness.stormPlans[0];
    expect(triggerActivated(plan.triggers[0])).toBe(true);
    expect(triggerActivated(plan.triggers[1])).toBe(false);
    expect(stormReadiness(plan)).toBe(25);
  });
});
