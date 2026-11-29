import {
  daysBetween,
  rangesOverlap,
  type Id,
  type ValidationIssue,
} from "./domain";

export type RecordState =
  | "draft"
  | "active"
  | "closed"
  | "cancelled";
export type ApprovalState =
  | "not-required"
  | "pending"
  | "approved"
  | "declined"
  | "expired";
export type Severity =
  | "low"
  | "medium"
  | "high"
  | "critical";
export type Role =
  | "administrator"
  | "harbor-master"
  | "service-manager"
  | "technician"
  | "fuel-clerk"
  | "accounting"
  | "viewer";
export type Permission =
  | "customer.read"
  | "customer.write"
  | "reservation.read"
  | "reservation.write"
  | "service.read"
  | "service.write"
  | "fuel.write"
  | "billing.read"
  | "billing.write"
  | "safety.write"
  | "settings.write"
  | "audit.read";

export interface DockPlan {
  id: Id;
  name: string;
  orientation:
    | "north-south"
    | "east-west";
  walkwayFeet: number;
  accessLevel:
    | "public"
    | "customer"
    | "staff";
  utilityZone: string;
  emergencyStationIds: Id[];
}
export interface BerthWindow {
  slipId: Id;
  startDate: string;
  endDate: string;
  sourceType:
    | "reservation"
    | "contract"
    | "maintenance"
    | "closure";
  sourceId: Id;
  label: string;
  color: string;
}
export interface SeasonalContract {
  id: Id;
  customerId: Id;
  boatId: Id;
  slipId?: Id;
  season:
    | "summer"
    | "winter"
    | "annual";
  startDate: string;
  endDate: string;
  billingCycle:
    | "upfront"
    | "monthly"
    | "quarterly";
  baseRate: number;
  utilityPlan:
    | "metered"
    | "included"
    | "none";
  deposit: number;
  state: RecordState;
  signedAt?: string;
  renewalNoticeDate: string;
}
export interface StorageAssignment {
  id: Id;
  boatId: Id;
  locationCode: string;
  storageType:
    | "wet"
    | "dry-rack"
    | "yard"
    | "indoor";
  startDate: string;
  endDate: string;
  blocked: boolean;
  blockReason?: string;
  monthlyRate: number;
  state: RecordState;
}
export interface YardMovement {
  id: Id;
  boatId: Id;
  kind:
    | "launch"
    | "haul"
    | "block"
    | "unblock"
    | "relocate";
  scheduledStart: string;
  scheduledEnd: string;
  equipmentId: Id;
  operatorId: Id;
  origin: string;
  destination: string;
  status:
    | "requested"
    | "scheduled"
    | "in-progress"
    | "complete"
    | "cancelled";
  checklistComplete: boolean;
  notes: string;
}
export interface YardEquipment {
  id: Id;
  name: string;
  kind:
    | "travel-lift"
    | "forklift"
    | "trailer"
    | "crane";
  maxWeightLb: number;
  maxBeamFt: number;
  unavailableWindows: {
    start: string;
    end: string;
    reason: string;
  }[];
  inspectionDue: string;
}
export interface VesselDocument {
  id: Id;
  boatId: Id;
  kind:
    | "registration"
    | "insurance"
    | "survey"
    | "title"
    | "photo"
    | "other";
  filename: string;
  issuedAt?: string;
  expiresAt?: string;
  verifiedAt?: string;
  status:
    | "current"
    | "expiring"
    | "expired"
    | "rejected";
  notes: string;
}
export interface CustomerDocument {
  id: Id;
  customerId: Id;
  kind:
    | "agreement"
    | "waiver"
    | "tax-certificate"
    | "correspondence"
    | "other";
  filename: string;
  createdAt: string;
  expiresAt?: string;
  status:
    | "current"
    | "expired"
    | "rejected";
}
export interface RateRule {
  id: Id;
  name: string;
  priority: number;
  enabled: boolean;
  appliesTo:
    | "transient"
    | "seasonal"
    | "storage"
    | "launch"
    | "service";
  adjustmentType:
    | "fixed"
    | "percent"
    | "replace";
  adjustment: number;
  minimumNights?: number;
  startDate?: string;
  endDate?: string;
  daysOfWeek?: number[];
  customerTags?: string[];
  slipTags?: string[];
}
export interface PriceQuote {
  baseAmount: number;
  adjustments: {
    ruleId: Id;
    label: string;
    amount: number;
  }[];
  tax: number;
  total: number;
  currency: "USD";
  expiresAt: string;
}
export interface ConflictResolution {
  id: Id;
  reservationId: Id;
  conflictIds: Id[];
  strategy:
    | "move-slip"
    | "change-dates"
    | "split-stay"
    | "waitlist"
    | "cancel";
  proposedSlipIds: Id[];
  proposedStart?: string;
  proposedEnd?: string;
  impactAmount: number;
  state: ApprovalState;
  createdAt: string;
}
export interface WaitlistScoreInput {
  createdAt: string;
  desiredStart: string;
  priority:
    | "normal"
    | "returning"
    | "emergency";
  customerStayCount: number;
  flexibleDates: boolean;
  flexibleSlip: boolean;
  depositReady: boolean;
}
export interface WaitlistOffer {
  id: Id;
  waitlistId: Id;
  slipId: Id;
  offeredAt: string;
  expiresAt: string;
  quotedAmount: number;
  status:
    | "open"
    | "accepted"
    | "declined"
    | "expired";
  responseAt?: string;
}
export interface MeterReading {
  id: Id;
  meterId: Id;
  slipId: Id;
  utility:
    "electric" | "water";
  readAt: string;
  reading: number;
  source:
    | "manual"
    | "import"
    | "estimated";
  technicianId?: Id;
  photoName?: string;
  note: string;
}
export interface UtilityMeter {
  id: Id;
  slipId: Id;
  utility:
    "electric" | "water";
  serial: string;
  unit: "kWh" | "gallon";
  multiplier: number;
  active: boolean;
  installedAt: string;
  lastServiceAt?: string;
}
export interface AccessCredential {
  id: Id;
  customerId?: Id;
  staffId?: Id;
  kind:
    | "key"
    | "card"
    | "fob"
    | "code";
  identifier: string;
  issuedAt: string;
  expiresAt?: string;
  returnedAt?: string;
  deposit: number;
  accessZones: string[];
  status:
    | "available"
    | "issued"
    | "lost"
    | "disabled"
    | "returned";
}
export interface RepairEstimateLine {
  id: Id;
  kind:
    | "labor"
    | "part"
    | "fee"
    | "discount";
  description: string;
  quantity: number;
  unitPrice: number;
  taxable: boolean;
  partId?: Id;
}
export interface RepairEstimate {
  id: Id;
  workOrderId: Id;
  revision: number;
  lines: RepairEstimateLine[];
  taxRate: number;
  approval: ApprovalState;
  sentAt?: string;
  approvedAt?: string;
  expiresAt: string;
  customerNote: string;
  internalNote: string;
}
export interface LaborEntry {
  id: Id;
  workOrderId: Id;
  technicianId: Id;
  startedAt: string;
  endedAt?: string;
  breakMinutes: number;
  billable: boolean;
  rate: number;
  note: string;
}
export interface Technician {
  id: Id;
  name: string;
  certifications: string[];
  skills: string[];
  hourlyCost: number;
  active: boolean;
  shiftIds: Id[];
}
export interface TechnicianAssignment {
  id: Id;
  technicianId: Id;
  workOrderId: Id;
  start: string;
  end: string;
  role:
    | "lead"
    | "assist"
    | "inspect";
  state: RecordState;
}
export interface InventoryPart {
  id: Id;
  sku: string;
  name: string;
  category: string;
  unit:
    | "each"
    | "foot"
    | "gallon"
    | "kit";
  quantityOnHand: number;
  quantityCommitted: number;
  reorderPoint: number;
  reorderQuantity: number;
  unitCost: number;
  retailPrice: number;
  taxable: boolean;
  location: string;
  vendorId?: Id;
}
export interface InventoryMovement {
  id: Id;
  partId: Id;
  kind:
    | "receive"
    | "consume"
    | "return"
    | "adjust"
    | "transfer";
  quantity: number;
  occurredAt: string;
  workOrderId?: Id;
  purchaseOrderId?: Id;
  fromLocation?: string;
  toLocation?: string;
  reason: string;
}
export interface Vendor {
  id: Id;
  name: string;
  email: string;
  phone: string;
  paymentTermsDays: number;
  accountReference: string;
  active: boolean;
  notes: string;
}
export interface PurchaseOrderLine {
  id: Id;
  partId?: Id;
  description: string;
  quantity: number;
  unitCost: number;
  receivedQuantity: number;
  taxRate: number;
}
export interface PurchaseOrder {
  id: Id;
  number: string;
  vendorId: Id;
  orderedAt: string;
  expectedAt?: string;
  status:
    | "draft"
    | "submitted"
    | "partial"
    | "received"
    | "cancelled";
  lines: PurchaseOrderLine[];
  shipping: number;
  note: string;
}
export interface FuelTank {
  id: Id;
  fuelType:
    | "gasoline"
    | "diesel";
  name: string;
  capacityGallons: number;
  measuredGallons: number;
  bookGallons: number;
  lowLevelGallons: number;
  lastMeasuredAt: string;
  varianceTolerancePercent: number;
}
export interface FuelDelivery {
  id: Id;
  tankId: Id;
  vendorId: Id;
  deliveredAt: string;
  billOfLading: string;
  grossGallons: number;
  netGallons: number;
  unitCost: number;
  taxPerGallon: number;
  startingGauge: number;
  endingGauge: number;
  acceptedBy: Id;
  note: string;
}
export interface FuelPrice {
  id: Id;
  fuelType:
    | "gasoline"
    | "diesel";
  effectiveAt: string;
  costPerGallon: number;
  marginPerGallon: number;
  federalTax: number;
  stateTax: number;
  localTax: number;
  memberDiscount: number;
  cashDiscount: number;
}
export interface PosLine {
  id: Id;
  kind:
    | "fuel"
    | "part"
    | "service"
    | "fee"
    | "discount";
  referenceId?: Id;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}
export interface PosTransaction {
  id: Id;
  number: string;
  customerId?: Id;
  boatId?: Id;
  openedAt: string;
  closedAt?: string;
  cashierId: Id;
  lines: PosLine[];
  tenders: {
    method:
      | "cash"
      | "card"
      | "account"
      | "gift";
    amount: number;
    reference: string;
  }[];
  status:
    | "open"
    | "paid"
    | "void"
    | "refunded";
}
export interface CreditMemo {
  id: Id;
  customerId: Id;
  invoiceId?: Id;
  number: string;
  issuedAt: string;
  amount: number;
  remainingAmount: number;
  reason: string;
  state: RecordState;
}
export interface Refund {
  id: Id;
  paymentId: Id;
  amount: number;
  refundedAt: string;
  method:
    | "original"
    | "cash"
    | "check";
  reference: string;
  reason: string;
  state: ApprovalState;
}
export interface Incident {
  id: Id;
  occurredAt: string;
  reportedAt: string;
  location: string;
  severity: Severity;
  category:
    | "injury"
    | "property"
    | "security"
    | "fire"
    | "weather"
    | "other";
  peopleInvolved: string[];
  vesselIds: Id[];
  description: string;
  immediateAction: string;
  followUp: string;
  status:
    | "open"
    | "investigating"
    | "closed";
  reportable: boolean;
  attachments: string[];
}
export interface EnvironmentalLog {
  id: Id;
  occurredAt: string;
  kind:
    | "spill"
    | "sheen"
    | "waste"
    | "water-quality"
    | "wildlife"
    | "inspection";
  location: string;
  quantity?: number;
  unit?: string;
  description: string;
  response: string;
  agencyNotified?: string;
  status:
    | "observed"
    | "contained"
    | "remediated"
    | "reported";
}
export interface SafetyInspection {
  id: Id;
  template: string;
  location: string;
  inspectedAt: string;
  inspectorId: Id;
  items: {
    label: string;
    result:
      | "pass"
      | "fail"
      | "na";
    note: string;
  }[];
  correctiveActions: string[];
  dueAt?: string;
  closedAt?: string;
}
export interface StaffMember {
  id: Id;
  name: string;
  role: Role;
  email: string;
  phone: string;
  active: boolean;
  certifications: {
    name: string;
    expiresAt?: string;
  }[];
  emergencyContact: string;
}
export interface StaffShift {
  id: Id;
  staffId: Id;
  start: string;
  end: string;
  station:
    | "office"
    | "dock"
    | "yard"
    | "service"
    | "fuel"
    | "on-call";
  status:
    | "planned"
    | "confirmed"
    | "worked"
    | "missed"
    | "cancelled";
  breaks: {
    start: string;
    end: string;
  }[];
  note: string;
}
export interface Notification {
  id: Id;
  channel:
    | "in-app"
    | "email-preview"
    | "sms-preview";
  recipientType:
    "customer" | "staff";
  recipientId: Id;
  template: string;
  subject: string;
  body: string;
  scheduledAt: string;
  sentAt?: string;
  status:
    | "draft"
    | "scheduled"
    | "sent"
    | "failed"
    | "cancelled";
  relatedEntity?: {
    type: string;
    id: Id;
  };
  error?: string;
}
export interface ReportDefinition {
  id: Id;
  name: string;
  category:
    | "occupancy"
    | "finance"
    | "service"
    | "fuel"
    | "inventory"
    | "safety"
    | "customer";
  columns: {
    key: string;
    label: string;
    format:
      | "text"
      | "number"
      | "money"
      | "date"
      | "percent";
  }[];
  filters: ReportFilter[];
  groupBy?: string;
  sort: {
    key: string;
    direction:
      "asc" | "desc";
  }[];
  accessRoles: Role[];
}
export interface ReportFilter {
  key: string;
  operator:
    | "eq"
    | "neq"
    | "contains"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "between"
    | "in";
  value:
    | string
    | number
    | boolean
    | (
        string | number
      )[];
}
export interface ImportColumn {
  source: string;
  target: string;
  required: boolean;
  transform?:
    | "trim"
    | "upper"
    | "lower"
    | "date"
    | "number"
    | "boolean";
}
export interface ImportPlan {
  entity:
    | "customers"
    | "boats"
    | "slips"
    | "inventory"
    | "meter-readings";
  columns: ImportColumn[];
  duplicateStrategy:
    | "reject"
    | "skip"
    | "update";
  dryRun: boolean;
}
export interface ImportResult<
  T,
> {
  accepted: T[];
  rejected: {
    row: number;
    source: Record<
      string,
      unknown
    >;
    issues: ValidationIssue[];
  }[];
  warnings: {
    row: number;
    message: string;
  }[];
}
export interface AuditRevision<
  T,
> {
  id: Id;
  entity: string;
  entityId: Id;
  version: number;
  at: string;
  actorId: Id;
  action:
    | "create"
    | "update"
    | "delete"
    | "restore";
  before?: T;
  after?: T;
  changedFields: string[];
  reason?: string;
}
export interface BackupEnvelope<
  T,
> {
  schemaVersion: number;
  exportedAt: string;
  applicationVersion: string;
  checksum: string;
  recordCounts: Record<
    string,
    number
  >;
  data: T;
}
export interface RolePolicy {
  role: Role;
  permissions: Permission[];
  description: string;
}

export const rolePolicies: RolePolicy[] =
  [
    {
      role: "administrator",
      permissions: [
        "customer.read",
        "customer.write",
        "reservation.read",
        "reservation.write",
        "service.read",
        "service.write",
        "fuel.write",
        "billing.read",
        "billing.write",
        "safety.write",
        "settings.write",
        "audit.read",
      ],
      description:
        "Full local demonstration access.",
    },
    {
      role: "harbor-master",
      permissions: [
        "customer.read",
        "customer.write",
        "reservation.read",
        "reservation.write",
        "service.read",
        "fuel.write",
        "billing.read",
        "safety.write",
        "audit.read",
      ],
      description:
        "Dock, customer, reservation, and safety operations.",
    },
    {
      role: "service-manager",
      permissions: [
        "customer.read",
        "service.read",
        "service.write",
        "billing.read",
        "safety.write",
        "audit.read",
      ],
      description:
        "Repair planning, estimates, labor, parts, and safety.",
    },
    {
      role: "technician",
      permissions: [
        "customer.read",
        "service.read",
        "service.write",
        "safety.write",
      ],
      description:
        "Assigned repair and inspection activity.",
    },
    {
      role: "fuel-clerk",
      permissions: [
        "customer.read",
        "fuel.write",
        "billing.read",
      ],
      description:
        "Fuel dock sales and reconciliation.",
    },
    {
      role: "accounting",
      permissions: [
        "customer.read",
        "reservation.read",
        "service.read",
        "billing.read",
        "billing.write",
        "audit.read",
      ],
      description:
        "Invoices, payments, credits, refunds, and audit.",
    },
    {
      role: "viewer",
      permissions: [
        "customer.read",
        "reservation.read",
        "service.read",
        "billing.read",
      ],
      description:
        "Read-only operational visibility.",
    },
  ];

export function can(
  role: Role,
  permission: Permission,
): boolean {
  return (
    rolePolicies
      .find(
        (policy) =>
          policy.role ===
          role,
      )
      ?.permissions.includes(
        permission,
      ) ?? false
  );
}
export function overlapMinutes(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): number {
  const start = Math.max(
    Date.parse(startA),
    Date.parse(startB),
  );
  const end = Math.min(
    Date.parse(endA),
    Date.parse(endB),
  );
  return Math.max(
    0,
    Math.round(
      (end - start) /
        60_000,
    ),
  );
}
export function validateSeasonalContract(
  contract: SeasonalContract,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    !contract.customerId
  )
    issues.push({
      field:
        "customerId",
      message:
        "Customer is required.",
    });
  if (!contract.boatId)
    issues.push({
      field: "boatId",
      message:
        "Boat is required.",
    });
  if (
    contract.endDate <=
    contract.startDate
  )
    issues.push({
      field: "endDate",
      message:
        "Contract end must follow start.",
    });
  if (
    contract.baseRate < 0
  )
    issues.push({
      field: "baseRate",
      message:
        "Base rate cannot be negative.",
    });
  if (
    contract.deposit < 0
  )
    issues.push({
      field: "deposit",
      message:
        "Deposit cannot be negative.",
    });
  if (
    contract.renewalNoticeDate >
    contract.endDate
  )
    issues.push({
      field:
        "renewalNoticeDate",
      message:
        "Renewal notice must occur before contract end.",
    });
  return issues;
}
export function yardMovementIssues(
  candidate: YardMovement,
  existing: YardMovement[],
  equipment: YardEquipment[],
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    candidate.scheduledEnd <=
    candidate.scheduledStart
  )
    issues.push({
      field:
        "scheduledEnd",
      message:
        "Movement end must follow start.",
    });
  const machine =
    equipment.find(
      (item) =>
        item.id ===
        candidate.equipmentId,
    );
  if (!machine)
    issues.push({
      field:
        "equipmentId",
      message:
        "Equipment was not found.",
    });
  if (
    machine?.unavailableWindows.some(
      (window) =>
        overlapMinutes(
          candidate.scheduledStart,
          candidate.scheduledEnd,
          window.start,
          window.end,
        ) > 0,
    )
  )
    issues.push({
      field:
        "equipmentId",
      message:
        "Equipment is unavailable in this window.",
    });
  if (
    existing.some(
      (item) =>
        item.id !==
          candidate.id &&
        item.equipmentId ===
          candidate.equipmentId &&
        item.status !==
          "cancelled" &&
        overlapMinutes(
          candidate.scheduledStart,
          candidate.scheduledEnd,
          item.scheduledStart,
          item.scheduledEnd,
        ) > 0,
    )
  )
    issues.push({
      field:
        "scheduledStart",
      message:
        "Equipment already has an overlapping movement.",
    });
  return issues;
}
export function documentStatus(
  expiresAt:
    string | undefined,
  now: string,
  warningDays = 30,
): VesselDocument["status"] {
  if (!expiresAt)
    return "current";
  if (
    expiresAt <
    now.slice(0, 10)
  )
    return "expired";
  const warning =
    new Date(now);
  warning.setUTCDate(
    warning.getUTCDate() +
      warningDays,
  );
  return expiresAt <=
    warning
      .toISOString()
      .slice(0, 10)
    ? "expiring"
    : "current";
}
export function quoteRate(
  baseNightly: number,
  startDate: string,
  endDate: string,
  rules: RateRule[],
  context: {
    customerTags: string[];
    slipTags: string[];
  },
  taxRate: number,
  now: string,
): PriceQuote {
  const nights =
    daysBetween(
      startDate,
      endDate,
    );
  let running =
    baseNightly * nights;
  const adjustments: PriceQuote["adjustments"] =
    [];
  const weekdaySet =
    new Set<number>();
  for (
    let index = 0;
    index < nights;
    index += 1
  ) {
    const date =
      new Date(
        `${startDate}T12:00:00Z`,
      );
    date.setUTCDate(
      date.getUTCDate() +
        index,
    );
    weekdaySet.add(
      date.getUTCDay(),
    );
  }
  for (const rule of [
    ...rules,
  ]
    .filter(
      (item) =>
        item.enabled,
    )
    .sort(
      (a, b) =>
        a.priority -
        b.priority,
    )) {
    if (
      rule.minimumNights &&
      nights <
        rule.minimumNights
    )
      continue;
    if (
      rule.startDate &&
      endDate <=
        rule.startDate
    )
      continue;
    if (
      rule.endDate &&
      startDate >=
        rule.endDate
    )
      continue;
    if (
      rule.daysOfWeek
        ?.length &&
      !rule.daysOfWeek.some(
        (day) =>
          weekdaySet.has(
            day,
          ),
      )
    )
      continue;
    if (
      rule.customerTags
        ?.length &&
      !rule.customerTags.some(
        (tag) =>
          context.customerTags.includes(
            tag,
          ),
      )
    )
      continue;
    if (
      rule.slipTags
        ?.length &&
      !rule.slipTags.some(
        (tag) =>
          context.slipTags.includes(
            tag,
          ),
      )
    )
      continue;
    const before =
      running;
    if (
      rule.adjustmentType ===
      "fixed"
    )
      running +=
        rule.adjustment;
    if (
      rule.adjustmentType ===
      "percent"
    )
      running *=
        1 +
        rule.adjustment /
          100;
    if (
      rule.adjustmentType ===
      "replace"
    )
      running =
        rule.adjustment *
        nights;
    adjustments.push({
      ruleId: rule.id,
      label: rule.name,
      amount:
        running - before,
    });
  }
  const tax = Math.max(
    0,
    running * taxRate,
  );
  const expires =
    new Date(now);
  expires.setUTCDate(
    expires.getUTCDate() +
      2,
  );
  return {
    baseAmount:
      baseNightly *
      nights,
    adjustments,
    tax,
    total: running + tax,
    currency: "USD",
    expiresAt:
      expires.toISOString(),
  };
}
export function scoreWaitlist(
  input: WaitlistScoreInput,
  now: string,
): number {
  const ageDays =
    Math.max(
      0,
      daysBetween(
        input.createdAt.slice(
          0,
          10,
        ),
        now.slice(0, 10),
      ),
    );
  const urgencyDays =
    daysBetween(
      now.slice(0, 10),
      input.desiredStart,
    );
  const priority =
    input.priority ===
    "emergency"
      ? 100
      : input.priority ===
          "returning"
        ? 30
        : 0;
  return (
    priority +
    Math.min(
      ageDays,
      90,
    ) *
      1.5 +
    Math.min(
      input.customerStayCount,
      20,
    ) *
      2 +
    (input.flexibleDates
      ? 12
      : 0) +
    (input.flexibleSlip
      ? 8
      : 0) +
    (input.depositReady
      ? 15
      : 0) +
    Math.max(
      0,
      30 - urgencyDays,
    )
  );
}
export function expireOffers(
  offers: WaitlistOffer[],
  now: string,
): WaitlistOffer[] {
  return offers.map(
    (offer) =>
      offer.status ===
        "open" &&
      offer.expiresAt <
        now
        ? {
            ...offer,
            status:
              "expired",
          }
        : offer,
  );
}
export function meterConsumption(
  previous: MeterReading,
  current: MeterReading,
  meter: UtilityMeter,
): number {
  if (
    previous.meterId !==
      current.meterId ||
    meter.id !==
      current.meterId
  )
    throw new Error(
      "Readings must belong to the same meter.",
    );
  if (
    current.readAt <=
    previous.readAt
  )
    throw new Error(
      "Current reading must be later.",
    );
  if (
    current.reading <
    previous.reading
  )
    throw new Error(
      "Meter reading cannot decrease without a documented reset.",
    );
  return (
    (current.reading -
      previous.reading) *
    meter.multiplier
  );
}
export function credentialIssues(
  credential: AccessCredential,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    !credential.identifier.trim()
  )
    issues.push({
      field:
        "identifier",
      message:
        "Credential identifier is required.",
    });
  if (
    !credential.customerId &&
    !credential.staffId &&
    credential.status ===
      "issued"
  )
    issues.push({
      field:
        "customerId",
      message:
        "Issued credentials need an assignee.",
    });
  if (
    credential.customerId &&
    credential.staffId
  )
    issues.push({
      field: "staffId",
      message:
        "A credential cannot have two assignees.",
    });
  if (
    credential.deposit <
    0
  )
    issues.push({
      field: "deposit",
      message:
        "Deposit cannot be negative.",
    });
  if (
    credential.expiresAt &&
    credential.expiresAt <
      credential.issuedAt
  )
    issues.push({
      field: "expiresAt",
      message:
        "Expiry must follow issue date.",
    });
  return issues;
}
export function estimateSubtotal(
  estimate: RepairEstimate,
): number {
  return estimate.lines.reduce(
    (sum, line) =>
      sum +
      line.quantity *
        line.unitPrice,
    0,
  );
}
export function estimateTax(
  estimate: RepairEstimate,
): number {
  return estimate.lines.reduce(
    (sum, line) =>
      sum +
      (line.taxable
        ? line.quantity *
          line.unitPrice *
          estimate.taxRate
        : 0),
    0,
  );
}
export function estimateTotal(
  estimate: RepairEstimate,
): number {
  return (
    estimateSubtotal(
      estimate,
    ) +
    estimateTax(estimate)
  );
}
export function laborDurationHours(
  entry: LaborEntry,
): number {
  if (!entry.endedAt)
    return 0;
  const minutes =
    Math.max(
      0,
      (Date.parse(
        entry.endedAt,
      ) -
        Date.parse(
          entry.startedAt,
        )) /
        60_000 -
        entry.breakMinutes,
    );
  return minutes / 60;
}
export function laborCharge(
  entries: LaborEntry[],
): number {
  return entries
    .filter(
      (entry) =>
        entry.billable,
    )
    .reduce(
      (sum, entry) =>
        sum +
        laborDurationHours(
          entry,
        ) *
          entry.rate,
      0,
    );
}
export function technicianConflict(
  candidate: TechnicianAssignment,
  assignments: TechnicianAssignment[],
):
  | TechnicianAssignment
  | undefined {
  return assignments.find(
    (item) =>
      item.id !==
        candidate.id &&
      item.technicianId ===
        candidate.technicianId &&
      item.state ===
        "active" &&
      overlapMinutes(
        candidate.start,
        candidate.end,
        item.start,
        item.end,
      ) > 0,
  );
}
export function availableQuantity(
  part: InventoryPart,
): number {
  return Math.max(
    0,
    part.quantityOnHand -
      part.quantityCommitted,
  );
}
export function reorderSuggestions(
  parts: InventoryPart[],
): {
  partId: Id;
  quantity: number;
  reason: string;
}[] {
  return parts
    .filter(
      (part) =>
        availableQuantity(
          part,
        ) <=
        part.reorderPoint,
    )
    .map((part) => ({
      partId: part.id,
      quantity: Math.max(
        part.reorderQuantity,
        part.reorderPoint *
          2 -
          availableQuantity(
            part,
          ),
      ),
      reason: `${part.name} has ${availableQuantity(part)} ${part.unit} available at a reorder point of ${part.reorderPoint}.`,
    }));
}
export function applyInventoryMovement(
  part: InventoryPart,
  movement: InventoryMovement,
): InventoryPart {
  if (
    movement.partId !==
    part.id
  )
    throw new Error(
      "Movement does not reference this part.",
    );
  if (
    !Number.isFinite(
      movement.quantity,
    ) ||
    movement.quantity <=
      0
  )
    throw new Error(
      "Movement quantity must be positive.",
    );
  const incoming =
    movement.kind ===
      "receive" ||
    movement.kind ===
      "return";
  const outgoing =
    movement.kind ===
    "consume";
  const next =
    part.quantityOnHand +
    (incoming
      ? movement.quantity
      : outgoing
        ? -movement.quantity
        : movement.kind ===
            "adjust"
          ? movement.quantity
          : 0);
  if (next < 0)
    throw new Error(
      "Movement would create negative stock.",
    );
  return {
    ...part,
    quantityOnHand: next,
  };
}
export function purchaseOrderTotal(
  order: PurchaseOrder,
): number {
  const lines =
    order.lines.reduce(
      (sum, line) =>
        sum +
        line.quantity *
          line.unitCost *
          (1 +
            line.taxRate),
      0,
    );
  return (
    lines +
    order.shipping
  );
}
export function derivePurchaseOrderStatus(
  order: PurchaseOrder,
): PurchaseOrder["status"] {
  if (
    order.status ===
      "draft" ||
    order.status ===
      "cancelled"
  )
    return order.status;
  const ordered =
    order.lines.reduce(
      (sum, line) =>
        sum +
        line.quantity,
      0,
    );
  const received =
    order.lines.reduce(
      (sum, line) =>
        sum +
        line.receivedQuantity,
      0,
    );
  if (
    received >= ordered
  )
    return "received";
  if (received > 0)
    return "partial";
  return "submitted";
}
export function fuelVariance(
  tank: FuelTank,
): {
  gallons: number;
  percent: number;
  outsideTolerance: boolean;
} {
  const gallons =
    tank.measuredGallons -
    tank.bookGallons;
  const percent =
    tank.bookGallons
      ? (gallons /
          tank.bookGallons) *
        100
      : 0;
  return {
    gallons,
    percent,
    outsideTolerance:
      Math.abs(percent) >
      tank.varianceTolerancePercent,
  };
}
export function fuelDeliveryIssues(
  delivery: FuelDelivery,
  tank: FuelTank,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    delivery.netGallons <=
    0
  )
    issues.push({
      field:
        "netGallons",
      message:
        "Net delivery must be positive.",
    });
  if (
    delivery.grossGallons <
    delivery.netGallons
  )
    issues.push({
      field:
        "grossGallons",
      message:
        "Gross gallons cannot be below net gallons.",
    });
  if (
    delivery.endingGauge <
    delivery.startingGauge
  )
    issues.push({
      field:
        "endingGauge",
      message:
        "Ending gauge cannot be below starting gauge.",
    });
  if (
    delivery.endingGauge >
    tank.capacityGallons
  )
    issues.push({
      field:
        "endingGauge",
      message:
        "Ending gauge exceeds tank capacity.",
    });
  if (
    !delivery.billOfLading.trim()
  )
    issues.push({
      field:
        "billOfLading",
      message:
        "Bill of lading is required.",
    });
  return issues;
}
export function retailFuelPrice(
  price: FuelPrice,
  member = false,
  cash = false,
): number {
  return Math.max(
    0,
    price.costPerGallon +
      price.marginPerGallon +
      price.federalTax +
      price.stateTax +
      price.localTax -
      (member
        ? price.memberDiscount
        : 0) -
      (cash
        ? price.cashDiscount
        : 0),
  );
}
export function posSubtotal(
  transaction: PosTransaction,
): number {
  return transaction.lines.reduce(
    (sum, line) =>
      sum +
      line.quantity *
        line.unitPrice,
    0,
  );
}
export function posTax(
  transaction: PosTransaction,
): number {
  return transaction.lines.reduce(
    (sum, line) =>
      sum +
      Math.max(
        0,
        line.quantity *
          line.unitPrice *
          line.taxRate,
      ),
    0,
  );
}
export function posTotal(
  transaction: PosTransaction,
): number {
  return (
    posSubtotal(
      transaction,
    ) +
    posTax(transaction)
  );
}
export function posTendered(
  transaction: PosTransaction,
): number {
  return transaction.tenders.reduce(
    (sum, tender) =>
      sum +
      tender.amount,
    0,
  );
}
export function posBalance(
  transaction: PosTransaction,
): number {
  return (
    posTotal(
      transaction,
    ) -
    posTendered(
      transaction,
    )
  );
}
export function applyCredit(
  credit: CreditMemo,
  amount: number,
): CreditMemo {
  if (
    credit.state !==
    "active"
  )
    throw new Error(
      "Only active credits may be applied.",
    );
  if (amount <= 0)
    throw new Error(
      "Credit amount must be positive.",
    );
  if (
    amount >
    credit.remainingAmount
  )
    throw new Error(
      "Credit exceeds remaining amount.",
    );
  return {
    ...credit,
    remainingAmount:
      credit.remainingAmount -
      amount,
    state:
      credit.remainingAmount ===
      amount
        ? "closed"
        : credit.state,
  };
}
export function validateRefund(
  refund: Refund,
  originalPaymentAmount: number,
  priorRefunds: Refund[],
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  const alreadyRefunded =
    priorRefunds
      .filter(
        (item) =>
          item.paymentId ===
            refund.paymentId &&
          item.state ===
            "approved",
      )
      .reduce(
        (sum, item) =>
          sum +
          item.amount,
        0,
      );
  if (refund.amount <= 0)
    issues.push({
      field: "amount",
      message:
        "Refund must be positive.",
    });
  if (
    refund.amount +
      alreadyRefunded >
    originalPaymentAmount
  )
    issues.push({
      field: "amount",
      message:
        "Refund exceeds the unrefunded payment amount.",
    });
  if (
    !refund.reason.trim()
  )
    issues.push({
      field: "reason",
      message:
        "Refund reason is required.",
    });
  return issues;
}
export function agingBucket(
  dueAt: string,
  balance: number,
  asOf: string,
):
  | "current"
  | "1-30"
  | "31-60"
  | "61-90"
  | "90+"
  | "settled" {
  if (balance <= 0)
    return "settled";
  const days =
    daysBetween(
      dueAt,
      asOf,
    );
  if (dueAt >= asOf)
    return "current";
  if (days <= 30)
    return "1-30";
  if (days <= 60)
    return "31-60";
  if (days <= 90)
    return "61-90";
  return "90+";
}
export function incidentIssues(
  incident: Incident,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    !incident.location.trim()
  )
    issues.push({
      field: "location",
      message:
        "Incident location is required.",
    });
  if (
    incident.description.trim()
      .length < 20
  )
    issues.push({
      field:
        "description",
      message:
        "Provide at least 20 characters of factual description.",
    });
  if (
    !incident.immediateAction.trim()
  )
    issues.push({
      field:
        "immediateAction",
      message:
        "Immediate action is required.",
    });
  if (
    incident.reportedAt <
    incident.occurredAt
  )
    issues.push({
      field:
        "reportedAt",
      message:
        "Report time cannot precede occurrence.",
    });
  return issues;
}
export function inspectionCompletion(
  inspection: SafetyInspection,
): number {
  if (
    !inspection.items
      .length
  )
    return 0;
  return (
    inspection.items.filter(
      (item) =>
        item.result !==
        "na",
    ).length /
    inspection.items
      .length
  );
}
export function failedInspectionItems(
  inspection: SafetyInspection,
): SafetyInspection["items"] {
  return inspection.items.filter(
    (item) =>
      item.result ===
      "fail",
  );
}
export function shiftPaidHours(
  shift: StaffShift,
): number {
  const gross =
    Math.max(
      0,
      Date.parse(
        shift.end,
      ) -
        Date.parse(
          shift.start,
        ),
    ) / 3_600_000;
  const breaks =
    shift.breaks.reduce(
      (sum, item) =>
        sum +
        Math.max(
          0,
          Date.parse(
            item.end,
          ) -
            Date.parse(
              item.start,
            ),
        ) /
          3_600_000,
      0,
    );
  return Math.max(
    0,
    gross - breaks,
  );
}
export function shiftConflicts(
  candidate: StaffShift,
  shifts: StaffShift[],
): StaffShift[] {
  return shifts.filter(
    (shift) =>
      shift.id !==
        candidate.id &&
      shift.staffId ===
        candidate.staffId &&
      shift.status !==
        "cancelled" &&
      overlapMinutes(
        candidate.start,
        candidate.end,
        shift.start,
        shift.end,
      ) > 0,
  );
}
export function renderNotification(
  template: string,
  values: Record<
    string,
    string
  >,
): string {
  return template.replace(
    /\{\{([a-zA-Z0-9_.-]+)\}\}/g,
    (
      _match,
      key: string,
    ) =>
      values[key] ??
      `[missing:${key}]`,
  );
}
export function dueNotifications(
  notifications: Notification[],
  now: string,
): Notification[] {
  return notifications.filter(
    (item) =>
      item.status ===
        "scheduled" &&
      item.scheduledAt <=
        now,
  );
}
export function applyReportFilter(
  row: Record<
    string,
    unknown
  >,
  filter: ReportFilter,
): boolean {
  const actual =
    row[filter.key];
  const expected =
    filter.value;
  if (
    filter.operator ===
    "eq"
  )
    return (
      actual === expected
    );
  if (
    filter.operator ===
    "neq"
  )
    return (
      actual !== expected
    );
  if (
    filter.operator ===
    "contains"
  )
    return String(
      actual ?? "",
    )
      .toLowerCase()
      .includes(
        String(
          expected,
        ).toLowerCase(),
      );
  if (
    filter.operator ===
    "in"
  )
    return (
      Array.isArray(
        expected,
      ) &&
      expected.includes(
        actual as never,
      )
    );
  if (
    filter.operator ===
    "between"
  )
    return (
      Array.isArray(
        expected,
      ) &&
      actual != null &&
      actual >=
        expected[0] &&
      actual <=
        expected[1]
    );
  if (
    filter.operator ===
    "gt"
  )
    return (
      Number(actual) >
      Number(expected)
    );
  if (
    filter.operator ===
    "gte"
  )
    return (
      Number(actual) >=
      Number(expected)
    );
  if (
    filter.operator ===
    "lt"
  )
    return (
      Number(actual) <
      Number(expected)
    );
  if (
    filter.operator ===
    "lte"
  )
    return (
      Number(actual) <=
      Number(expected)
    );
  return false;
}
export function runReport(
  rows: Record<
    string,
    unknown
  >[],
  report: ReportDefinition,
): Record<
  string,
  unknown
>[] {
  const filtered =
    rows.filter((row) =>
      report.filters.every(
        (filter) =>
          applyReportFilter(
            row,
            filter,
          ),
      ),
    );
  return [
    ...filtered,
  ].sort((a, b) => {
    for (const sort of report.sort) {
      const left =
        String(
          a[sort.key] ??
            "",
        );
      const right =
        String(
          b[sort.key] ??
            "",
        );
      const result =
        left.localeCompare(
          right,
          undefined,
          {
            numeric: true,
          },
        );
      if (result)
        return sort.direction ===
          "asc"
          ? result
          : -result;
    }
    return 0;
  });
}
export function parseCsv(
  text: string,
): string[][] {
  const rows: string[][] =
    [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (
    let index = 0;
    index < text.length;
    index += 1
  ) {
    const char =
      text[index];
    const next =
      text[index + 1];
    if (
      char === '"' &&
      quoted &&
      next === '"'
    ) {
      cell += '"';
      index += 1;
    } else if (
      char === '"'
    )
      quoted = !quoted;
    else if (
      char === "," &&
      !quoted
    ) {
      row.push(cell);
      cell = "";
    } else if (
      (char === "\n" ||
        char === "\r") &&
      !quoted
    ) {
      if (
        char === "\r" &&
        next === "\n"
      )
        index += 1;
      row.push(cell);
      if (
        row.some(
          (value) =>
            value.length,
        )
      )
        rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (quoted)
    throw new Error(
      "CSV contains an unclosed quoted field.",
    );
  row.push(cell);
  if (
    row.some(
      (value) =>
        value.length,
    )
  )
    rows.push(row);
  return rows;
}
export function toCsv(
  rows: Record<
    string,
    unknown
  >[],
  columns: string[],
): string {
  const escape = (
    value: unknown,
  ) => {
    const text =
      value == null
        ? ""
        : String(value);
    return /[",\r\n]/.test(
      text,
    )
      ? `"${text.replaceAll('"', '""')}"`
      : text;
  };
  return [
    columns
      .map(escape)
      .join(","),
    ...rows.map((row) =>
      columns
        .map((column) =>
          escape(
            row[column],
          ),
        )
        .join(","),
    ),
  ].join("\r\n");
}
export function changedFields<
  T extends object,
>(
  before: T,
  after: T,
): string[] {
  const keys = new Set([
    ...Object.keys(
      before,
    ),
    ...Object.keys(
      after,
    ),
  ]);
  return [...keys]
    .filter(
      (key) =>
        JSON.stringify(
          before[
            key as keyof T
          ],
        ) !==
        JSON.stringify(
          after[
            key as keyof T
          ],
        ),
    )
    .sort();
}
export function restoreRevision<
  T,
>(
  current: T,
  revision: AuditRevision<T>,
): T {
  if (!revision.before)
    throw new Error(
      "Revision has no previous state to restore.",
    );
  if (
    revision.action ===
    "restore"
  )
    throw new Error(
      "A restore revision cannot be restored recursively.",
    );
  return structuredClone(
    revision.before ??
      current,
  );
}
export function stableChecksum(
  value: unknown,
): string {
  const text =
    JSON.stringify(
      value,
      Object.keys(
        value as object,
      ).sort(),
    );
  let hash = 2166136261;
  for (
    let index = 0;
    index < text.length;
    index += 1
  ) {
    hash ^=
      text.charCodeAt(
        index,
      );
    hash = Math.imul(
      hash,
      16777619,
    );
  }
  return (hash >>> 0)
    .toString(16)
    .padStart(8, "0");
}
export function validateBackup<
  T,
>(
  backup: BackupEnvelope<T>,
  supportedSchema: number,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    backup.schemaVersion >
    supportedSchema
  )
    issues.push({
      field:
        "schemaVersion",
      message:
        "Backup was created by a newer unsupported schema.",
    });
  if (
    !backup.exportedAt ||
    Number.isNaN(
      Date.parse(
        backup.exportedAt,
      ),
    )
  )
    issues.push({
      field:
        "exportedAt",
      message:
        "Backup export time is invalid.",
    });
  if (
    stableChecksum(
      backup.data,
    ) !== backup.checksum
  )
    issues.push({
      field: "checksum",
      message:
        "Backup checksum does not match its data.",
    });
  return issues;
}
export function berthWindowsForRange(
  windows: BerthWindow[],
  startDate: string,
  endDate: string,
): BerthWindow[] {
  return windows
    .filter((window) =>
      rangesOverlap(
        startDate,
        endDate,
        window.startDate,
        window.endDate,
      ),
    )
    .sort(
      (a, b) =>
        a.startDate.localeCompare(
          b.startDate,
        ) ||
        a.slipId.localeCompare(
          b.slipId,
        ),
    );
}
