import type { Id, ValidationIssue } from "./domain";

export type AssetCondition =
  "serviceable" | "watch" | "unsafe" | "out-of-service";
export type RoundStatus = "planned" | "in-progress" | "review" | "closed";

export interface DockAsset {
  id: Id;
  dock: string;
  location: string;
  kind:
    | "pedestal"
    | "cleat"
    | "ladder"
    | "fire-extinguisher"
    | "life-ring"
    | "light"
    | "pumpout";
  label: string;
  installedAt: string;
  lastInspectedAt: string;
  nextInspectionAt: string;
  condition: AssetCondition;
  serviceTag?: string;
  notes: string;
}

export interface RoundObservation {
  id: Id;
  assetId: Id;
  observedAt: string;
  condition: AssetCondition;
  reading?: number;
  readingUnit?: string;
  note: string;
  photoReference?: string;
  immediateControl?: string;
}

export interface DockRound {
  id: Id;
  title: string;
  assignedTo: string;
  plannedAt: string;
  startedAt?: string;
  completedAt?: string;
  docks: string[];
  weather: string;
  tide: "rising" | "falling" | "slack";
  requiredAssetIds: Id[];
  observations: RoundObservation[];
  status: RoundStatus;
}

export interface CorrectiveWork {
  id: Id;
  observationId: Id;
  assetId: Id;
  title: string;
  priority: "routine" | "soon" | "immediate";
  assignedTeam: string;
  dueAt: string;
  isolated: boolean;
  partsNeeded: string[];
  resolution?: string;
  completedAt?: string;
  status: "open" | "assigned" | "complete" | "cancelled";
}

export function roundIssues(
  round: DockRound,
  assets: DockAsset[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!round.title.trim())
    issues.push({ field: "title", message: "Round title is required." });
  if (!round.assignedTo.trim())
    issues.push({
      field: "assignedTo",
      message: "Round must have an assignee.",
    });
  if (!round.docks.length)
    issues.push({ field: "docks", message: "Select at least one dock." });
  if (!round.weather.trim())
    issues.push({
      field: "weather",
      message: "Record weather and water conditions.",
    });
  const unknownAssets = round.requiredAssetIds.filter(
    (id) => !assets.some((asset) => asset.id === id),
  );
  if (unknownAssets.length)
    issues.push({
      field: "requiredAssetIds",
      message: "Round references unknown dock assets.",
    });
  if (round.status === "closed") {
    const observed = new Set(round.observations.map((item) => item.assetId));
    const missed = round.requiredAssetIds.filter((id) => !observed.has(id));
    if (missed.length)
      issues.push({
        field: "observations",
        message: `${missed.length} required asset(s) were not inspected.`,
      });
    if (!round.completedAt)
      issues.push({
        field: "completedAt",
        message: "Closed round requires a completion time.",
      });
  }
  return issues;
}

export function observationIssues(
  observation: RoundObservation,
  assets: DockAsset[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const asset = assets.find((item) => item.id === observation.assetId);
  if (!asset)
    issues.push({ field: "assetId", message: "Select a known asset." });
  if (!observation.note.trim())
    issues.push({ field: "note", message: "Record a factual observation." });
  if (
    observation.condition === "unsafe" &&
    !observation.immediateControl?.trim()
  ) {
    issues.push({
      field: "immediateControl",
      message: "Unsafe conditions require an immediate control.",
    });
  }
  if (
    observation.condition === "unsafe" &&
    !observation.photoReference?.trim()
  ) {
    issues.push({
      field: "photoReference",
      message: "Unsafe conditions require photo evidence.",
    });
  }
  if (observation.reading != null && !Number.isFinite(observation.reading)) {
    issues.push({
      field: "reading",
      message: "Asset reading must be numeric.",
    });
  }
  return issues;
}

export function roundCompletion(round: DockRound): number {
  if (!round.requiredAssetIds.length) return 100;
  const observed = new Set(round.observations.map((item) => item.assetId));
  return Math.round(
    (round.requiredAssetIds.filter((id) => observed.has(id)).length /
      round.requiredAssetIds.length) *
      100,
  );
}

export function deriveCorrectiveWork(
  observation: RoundObservation,
  asset: DockAsset,
): CorrectiveWork | undefined {
  if (observation.condition === "serviceable") return undefined;
  const priority =
    observation.condition === "unsafe" ||
    observation.condition === "out-of-service"
      ? "immediate"
      : observation.condition === "watch"
        ? "soon"
        : "routine";
  const due = new Date(observation.observedAt);
  due.setUTCDate(
    due.getUTCDate() +
      (priority === "immediate" ? 0 : priority === "soon" ? 7 : 30),
  );
  return {
    id: `corrective_${observation.id}`,
    observationId: observation.id,
    assetId: asset.id,
    title: `${asset.label}: ${observation.note}`,
    priority,
    assignedTeam:
      asset.kind === "pedestal" || asset.kind === "light"
        ? "Electrical"
        : "Dock crew",
    dueAt: due.toISOString(),
    isolated: Boolean(observation.immediateControl),
    partsNeeded: [],
    status: "open",
  };
}

export interface StormTrigger {
  id: Id;
  name: string;
  metric: "wind-mph" | "surge-feet" | "rain-inches" | "lightning-miles";
  threshold: number;
  observed: number;
  direction: "at-or-above" | "at-or-below";
  source: string;
}

export interface StormAction {
  id: Id;
  phase: "monitor" | "secure" | "evacuate" | "recover";
  area: "docks" | "yard" | "fuel" | "office" | "customers";
  title: string;
  owner: string;
  dueAt: string;
  required: boolean;
  completedAt?: string;
  note: string;
}

export interface StormPlan {
  id: Id;
  eventName: string;
  activatedAt: string;
  expectedAt: string;
  incidentLead: string;
  phase: StormAction["phase"];
  triggers: StormTrigger[];
  actions: StormAction[];
  customerNotice: string;
  lastBriefingAt: string;
  status: "monitoring" | "activated" | "recovering" | "closed";
}

export function triggerActivated(trigger: StormTrigger): boolean {
  return trigger.direction === "at-or-above"
    ? trigger.observed >= trigger.threshold
    : trigger.observed <= trigger.threshold;
}

export function stormReadiness(plan: StormPlan): number {
  const relevant = plan.actions.filter(
    (action) => action.required && action.phase === plan.phase,
  );
  if (!relevant.length) return 100;
  return Math.round(
    (relevant.filter((action) => action.completedAt).length / relevant.length) *
      100,
  );
}

export function stormPlanIssues(plan: StormPlan): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!plan.eventName.trim())
    issues.push({
      field: "eventName",
      message: "Weather event name is required.",
    });
  if (!plan.incidentLead.trim())
    issues.push({
      field: "incidentLead",
      message: "Incident lead is required.",
    });
  if (plan.expectedAt <= plan.activatedAt)
    issues.push({
      field: "expectedAt",
      message: "Expected arrival must follow activation.",
    });
  if (!plan.triggers.length)
    issues.push({
      field: "triggers",
      message: "At least one objective trigger is required.",
    });
  if (!plan.actions.some((action) => action.required))
    issues.push({
      field: "actions",
      message: "Plan needs required response actions.",
    });
  if (
    plan.status === "closed" &&
    plan.actions.some((action) => action.required && !action.completedAt)
  ) {
    issues.push({
      field: "actions",
      message: "Required storm actions remain incomplete.",
    });
  }
  return issues;
}

export interface PumpoutRequest {
  id: Id;
  vesselName: string;
  location: string;
  requestedAt: string;
  requestedWindowStart: string;
  requestedWindowEnd: string;
  tankCapacityGallons: number;
  estimatedGallons: number;
  deckFitting: "standard" | "threaded" | "custom";
  adapterRequired: boolean;
  customerPresent: boolean;
  accessNote: string;
  priority: "scheduled" | "same-day" | "overflow-risk";
  assignedOperator?: string;
  routeOrder?: number;
  startedAt?: string;
  completedAt?: string;
  actualGallons?: number;
  disposalLogReference?: string;
  status: "queued" | "assigned" | "servicing" | "complete" | "cancelled";
}

export interface PumpoutRoute {
  operator: string;
  serviceDate: string;
  requests: PumpoutRequest[];
  estimatedGallons: number;
  estimatedMinutes: number;
  capacityWarning: boolean;
}

export function pumpoutIssues(request: PumpoutRequest): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!request.vesselName.trim())
    issues.push({ field: "vesselName", message: "Vessel name is required." });
  if (!request.location.trim())
    issues.push({
      field: "location",
      message: "Service location is required.",
    });
  if (request.requestedWindowEnd <= request.requestedWindowStart)
    issues.push({
      field: "requestedWindowEnd",
      message: "Service window end must follow start.",
    });
  if (
    request.estimatedGallons <= 0 ||
    request.estimatedGallons > request.tankCapacityGallons
  )
    issues.push({
      field: "estimatedGallons",
      message: "Estimated volume must be positive and within tank capacity.",
    });
  if (!request.customerPresent && !request.accessNote.trim())
    issues.push({
      field: "accessNote",
      message: "Unattended service requires access instructions.",
    });
  if (
    request.status === "complete" &&
    (!request.actualGallons || !request.disposalLogReference)
  )
    issues.push({
      field: "disposalLogReference",
      message: "Completed service requires actual volume and disposal log.",
    });
  return issues;
}

export function buildPumpoutRoute(
  requests: PumpoutRequest[],
  operator: string,
  serviceDate: string,
  cartCapacityGallons: number,
): PumpoutRoute {
  const priorityRank = { "overflow-risk": 0, "same-day": 1, scheduled: 2 };
  const routeRequests = requests
    .filter(
      (request) =>
        request.status !== "complete" &&
        request.status !== "cancelled" &&
        request.requestedWindowStart.slice(0, 10) <= serviceDate &&
        request.requestedWindowEnd.slice(0, 10) >= serviceDate,
    )
    .sort(
      (a, b) =>
        priorityRank[a.priority] - priorityRank[b.priority] ||
        a.requestedWindowEnd.localeCompare(b.requestedWindowEnd) ||
        a.location.localeCompare(b.location),
    )
    .map((request, index) => ({
      ...request,
      assignedOperator: operator,
      routeOrder: index + 1,
      status: "assigned" as const,
    }));
  const estimatedGallons = routeRequests.reduce(
    (sum, request) => sum + request.estimatedGallons,
    0,
  );
  return {
    operator,
    serviceDate,
    requests: routeRequests,
    estimatedGallons,
    estimatedMinutes: routeRequests.reduce(
      (sum, request) =>
        sum +
        12 +
        Math.ceil(request.estimatedGallons / 8) +
        (request.adapterRequired ? 5 : 0),
      0,
    ),
    capacityWarning: estimatedGallons > cartCapacityGallons,
  };
}

export interface DockReadinessSnapshot {
  assets: DockAsset[];
  rounds: DockRound[];
  correctiveWork: CorrectiveWork[];
  stormPlans: StormPlan[];
  pumpoutRequests: PumpoutRequest[];
}

export const initialDockReadiness: DockReadinessSnapshot = {
  assets: [
    {
      id: "asset_a02_power",
      dock: "A",
      location: "Slip A-02",
      kind: "pedestal",
      label: "A-02 power pedestal",
      installedAt: "2021-04-12",
      lastInspectedAt: "2026-11-22",
      nextInspectionAt: "2026-11-29",
      condition: "serviceable",
      serviceTag: "EL-2204",
      notes: "",
    },
    {
      id: "asset_a04_ladder",
      dock: "A",
      location: "Between A-04/A-06",
      kind: "ladder",
      label: "Emergency ladder A-2",
      installedAt: "2022-03-08",
      lastInspectedAt: "2026-11-22",
      nextInspectionAt: "2026-11-29",
      condition: "watch",
      notes: "Lower rung has surface corrosion.",
    },
    {
      id: "asset_b_fire",
      dock: "B",
      location: "B gangway head",
      kind: "fire-extinguisher",
      label: "B dock extinguisher",
      installedAt: "2025-01-15",
      lastInspectedAt: "2026-10-29",
      nextInspectionAt: "2026-11-29",
      condition: "serviceable",
      serviceTag: "FE-991",
      notes: "",
    },
    {
      id: "asset_fuel_ring",
      dock: "Fuel",
      location: "Outer fuel face",
      kind: "life-ring",
      label: "Fuel dock life ring",
      installedAt: "2024-06-11",
      lastInspectedAt: "2026-11-22",
      nextInspectionAt: "2026-11-29",
      condition: "serviceable",
      notes: "",
    },
  ],
  rounds: [
    {
      id: "round_1129",
      title: "Sunday opening dock walk",
      assignedTo: "Morgan Price",
      plannedAt: "2026-11-29T07:00:00Z",
      startedAt: "2026-11-29T07:04:00Z",
      docks: ["A", "B", "Fuel"],
      weather: "NW 8 kt, clear, water level normal.",
      tide: "falling",
      requiredAssetIds: [
        "asset_a02_power",
        "asset_a04_ladder",
        "asset_b_fire",
        "asset_fuel_ring",
      ],
      observations: [
        {
          id: "obs_a02",
          assetId: "asset_a02_power",
          observedAt: "2026-11-29T07:12:00Z",
          condition: "serviceable",
          reading: 121.4,
          readingUnit: "volts",
          note: "Housing secure, outlets dry, breaker test passed.",
          photoReference: "a02-opening.jpg",
        },
      ],
      status: "in-progress",
    },
  ],
  correctiveWork: [],
  stormPlans: [
    {
      id: "storm_northwind",
      eventName: "Northwind coastal system",
      activatedAt: "2026-11-29T11:00:00Z",
      expectedAt: "2026-11-30T22:00:00Z",
      incidentLead: "Dana Harbor",
      phase: "secure",
      triggers: [
        {
          id: "trigger_wind",
          name: "Forecast sustained wind",
          metric: "wind-mph",
          threshold: 30,
          observed: 34,
          direction: "at-or-above",
          source: "Local marine forecast",
        },
        {
          id: "trigger_surge",
          name: "Forecast surge",
          metric: "surge-feet",
          threshold: 2,
          observed: 1.4,
          direction: "at-or-above",
          source: "Harbor gauge forecast",
        },
      ],
      actions: [
        {
          id: "storm_a1",
          phase: "secure",
          area: "docks",
          title: "Inspect transient vessel lines",
          owner: "Dock team",
          dueAt: "2026-11-30T12:00:00Z",
          required: true,
          note: "",
        },
        {
          id: "storm_a2",
          phase: "secure",
          area: "yard",
          title: "Lower jack stands and secure covers",
          owner: "Yard team",
          dueAt: "2026-11-30T14:00:00Z",
          required: true,
          note: "",
        },
        {
          id: "storm_a3",
          phase: "secure",
          area: "fuel",
          title: "Verify spill kit and shutdown",
          owner: "Fuel lead",
          dueAt: "2026-11-30T16:00:00Z",
          required: true,
          completedAt: "2026-11-29T13:00:00Z",
          note: "Seals intact.",
        },
        {
          id: "storm_a4",
          phase: "secure",
          area: "customers",
          title: "Send heavy-weather notice",
          owner: "Harbor office",
          dueAt: "2026-11-30T09:00:00Z",
          required: true,
          note: "",
        },
      ],
      customerNotice:
        "Strong winds are forecast. Check lines, remove loose canvas, and contact the harbor office if away.",
      lastBriefingAt: "2026-11-29T11:15:00Z",
      status: "activated",
    },
  ],
  pumpoutRequests: [
    {
      id: "pumpout_81",
      vesselName: "North Star",
      location: "B-14",
      requestedAt: "2026-11-29T08:10:00Z",
      requestedWindowStart: "2026-11-29T10:00:00Z",
      requestedWindowEnd: "2026-11-29T14:00:00Z",
      tankCapacityGallons: 32,
      estimatedGallons: 24,
      deckFitting: "standard",
      adapterRequired: false,
      customerPresent: true,
      accessNote: "",
      priority: "same-day",
      status: "queued",
    },
    {
      id: "pumpout_82",
      vesselName: "Sea Change",
      location: "A-08",
      requestedAt: "2026-11-28T17:20:00Z",
      requestedWindowStart: "2026-11-29T09:00:00Z",
      requestedWindowEnd: "2026-11-29T12:00:00Z",
      tankCapacityGallons: 48,
      estimatedGallons: 42,
      deckFitting: "threaded",
      adapterRequired: true,
      customerPresent: false,
      accessNote: "Deck fitting is aft of port helm; gate fob at office.",
      priority: "overflow-risk",
      status: "queued",
    },
    {
      id: "pumpout_83",
      vesselName: "Aster",
      location: "A-02",
      requestedAt: "2026-11-27T14:00:00Z",
      requestedWindowStart: "2026-11-29T13:00:00Z",
      requestedWindowEnd: "2026-11-29T17:00:00Z",
      tankCapacityGallons: 26,
      estimatedGallons: 18,
      deckFitting: "standard",
      adapterRequired: false,
      customerPresent: false,
      accessNote: "Service authorization and boarding permission on file.",
      priority: "scheduled",
      status: "queued",
    },
  ],
};
