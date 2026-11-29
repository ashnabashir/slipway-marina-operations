import type { Id, ValidationIssue } from "./domain";

export type WorkflowStatus =
  "draft" | "ready" | "blocked" | "active" | "complete" | "cancelled";
export type EvidenceStatus =
  "missing" | "submitted" | "verified" | "rejected" | "expired";

export interface YardBay {
  id: Id;
  code: string;
  zone: "wash" | "service" | "storage" | "launch";
  maxLengthFeet: number;
  maxBeamFeet: number;
  surface: "concrete" | "gravel" | "rack";
  power: boolean;
  water: boolean;
  occupiedBy?: Id;
  unavailableUntil?: string;
}

export interface HaulOutJob {
  id: Id;
  vesselName: string;
  customerName: string;
  lengthFeet: number;
  beamFeet: number;
  weightPounds: number;
  requestedAt: string;
  liftAt: string;
  launchAt: string;
  bayId?: Id;
  purpose: "survey" | "repair" | "paint" | "storage";
  services: string[];
  blockingNotes: string[];
  status: WorkflowStatus;
}

export interface YardAssignment {
  jobId: Id;
  bayId: Id;
  assignedAt: string;
  fitScore: number;
  warnings: string[];
}

export function haulOutIssues(
  job: HaulOutJob,
  bays: YardBay[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!job.vesselName.trim())
    issues.push({ field: "vesselName", message: "Vessel name is required." });
  if (job.lengthFeet <= 0)
    issues.push({ field: "lengthFeet", message: "Length must be positive." });
  if (job.beamFeet <= 0)
    issues.push({ field: "beamFeet", message: "Beam must be positive." });
  if (job.weightPounds <= 0)
    issues.push({ field: "weightPounds", message: "Weight must be positive." });
  if (job.launchAt <= job.liftAt)
    issues.push({ field: "launchAt", message: "Launch must follow haul-out." });
  if (job.bayId) {
    const bay = bays.find((item) => item.id === job.bayId);
    if (!bay)
      issues.push({
        field: "bayId",
        message: "Selected yard bay does not exist.",
      });
    if (bay && bay.maxLengthFeet < job.lengthFeet)
      issues.push({ field: "bayId", message: "Vessel exceeds bay length." });
    if (bay && bay.maxBeamFeet < job.beamFeet)
      issues.push({ field: "bayId", message: "Vessel exceeds bay beam." });
    if (bay?.occupiedBy && bay.occupiedBy !== job.id)
      issues.push({ field: "bayId", message: "Selected bay is occupied." });
  }
  return issues;
}

export function rankYardBays(
  job: HaulOutJob,
  bays: YardBay[],
): YardAssignment[] {
  return bays
    .filter(
      (bay) =>
        !bay.occupiedBy &&
        bay.maxLengthFeet >= job.lengthFeet &&
        bay.maxBeamFeet >= job.beamFeet,
    )
    .map((bay) => {
      const warnings: string[] = [];
      if (job.services.includes("pressure wash") && !bay.water)
        warnings.push("No water at bay");
      if (job.services.includes("electrical") && !bay.power)
        warnings.push("No shore power at bay");
      if (bay.unavailableUntil && bay.unavailableUntil > job.liftAt)
        warnings.push(`Unavailable until ${bay.unavailableUntil}`);
      const sizeWaste =
        bay.maxLengthFeet -
        job.lengthFeet +
        (bay.maxBeamFeet - job.beamFeet) * 2;
      return {
        jobId: job.id,
        bayId: bay.id,
        assignedAt: new Date().toISOString(),
        fitScore: Math.max(0, 100 - sizeWaste * 2 - warnings.length * 20),
        warnings,
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore);
}

export interface GuestContact {
  name: string;
  email: string;
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
}

export interface GuestVessel {
  name: string;
  registration: string;
  lengthFeet: number;
  beamFeet: number;
  draftFeet: number;
  shorePower: "none" | "30a" | "50a" | "dual-50a";
  homePort: string;
}

export interface GuestArrival {
  id: Id;
  confirmation: string;
  contact: GuestContact;
  vessel: GuestVessel;
  arrivalDate: string;
  departureDate: string;
  eta: string;
  assignedSlip: string;
  vehiclePlate: string;
  accessibilityNeeds: string;
  petCount: number;
  agreementAccepted: boolean;
  insuranceConfirmed: boolean;
  balanceDue: number;
  checklist: { id: Id; label: string; done: boolean; required: boolean }[];
  status: WorkflowStatus;
}

export function guestArrivalIssues(arrival: GuestArrival): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!arrival.contact.name.trim())
    issues.push({
      field: "contact.name",
      message: "Primary guest is required.",
    });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(arrival.contact.email))
    issues.push({
      field: "contact.email",
      message: "Enter a valid email address.",
    });
  if (!arrival.vessel.name.trim())
    issues.push({ field: "vessel.name", message: "Vessel name is required." });
  if (!arrival.vessel.registration.trim())
    issues.push({
      field: "vessel.registration",
      message: "Registration is required.",
    });
  if (arrival.departureDate <= arrival.arrivalDate)
    issues.push({
      field: "departureDate",
      message: "Departure must follow arrival.",
    });
  if (!arrival.agreementAccepted)
    issues.push({
      field: "agreementAccepted",
      message: "Dockage agreement must be accepted.",
    });
  if (!arrival.insuranceConfirmed)
    issues.push({
      field: "insuranceConfirmed",
      message: "Insurance confirmation is required.",
    });
  const missing = arrival.checklist.filter(
    (item) => item.required && !item.done,
  );
  if (missing.length)
    issues.push({
      field: "checklist",
      message: `${missing.length} required arrival task(s) remain.`,
    });
  return issues;
}

export function guestReadiness(arrival: GuestArrival): number {
  const fields = [
    Boolean(arrival.contact.name),
    Boolean(arrival.contact.email),
    Boolean(arrival.contact.phone),
    Boolean(arrival.contact.emergencyName),
    Boolean(arrival.vessel.name),
    Boolean(arrival.vessel.registration),
    Boolean(arrival.assignedSlip),
    arrival.agreementAccepted,
    arrival.insuranceConfirmed,
    arrival.checklist.every((item) => !item.required || item.done),
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

export interface UtilityTariff {
  id: Id;
  utility: "electric" | "water";
  unit: "kWh" | "gallon";
  unitRate: number;
  serviceFee: number;
  taxRate: number;
  minimumCharge: number;
  effectiveAt: string;
}

export interface MeterCycle {
  id: Id;
  accountName: string;
  slipCode: string;
  meterSerial: string;
  utility: UtilityTariff["utility"];
  periodStart: string;
  periodEnd: string;
  openingReading: number;
  closingReading?: number;
  multiplier: number;
  source: "manual" | "photo" | "estimated";
  photoReference?: string;
  note: string;
  status: "open" | "review" | "posted";
}

export interface UtilityCharge {
  cycleId: Id;
  usage: number;
  usageAmount: number;
  serviceFee: number;
  tax: number;
  total: number;
  estimated: boolean;
}

export function meterCycleIssues(cycle: MeterCycle): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!cycle.meterSerial.trim())
    issues.push({ field: "meterSerial", message: "Meter serial is required." });
  if (cycle.periodEnd <= cycle.periodStart)
    issues.push({
      field: "periodEnd",
      message: "Billing period end must follow start.",
    });
  if (cycle.closingReading == null)
    issues.push({
      field: "closingReading",
      message: "A closing reading is required.",
    });
  if (
    cycle.closingReading != null &&
    cycle.closingReading < cycle.openingReading
  )
    issues.push({
      field: "closingReading",
      message: "Closing reading cannot be below opening reading.",
    });
  if (cycle.multiplier <= 0)
    issues.push({
      field: "multiplier",
      message: "Meter multiplier must be positive.",
    });
  if (cycle.source === "photo" && !cycle.photoReference)
    issues.push({
      field: "photoReference",
      message: "Photo readings require evidence.",
    });
  return issues;
}

export function calculateUtilityCharge(
  cycle: MeterCycle,
  tariff: UtilityTariff,
): UtilityCharge {
  if (cycle.utility !== tariff.utility)
    throw new Error("Tariff utility does not match meter cycle.");
  const usage = Math.max(
    0,
    ((cycle.closingReading ?? cycle.openingReading) - cycle.openingReading) *
      cycle.multiplier,
  );
  const usageAmount = usage * tariff.unitRate;
  const pretax = Math.max(
    tariff.minimumCharge,
    usageAmount + tariff.serviceFee,
  );
  const tax = pretax * tariff.taxRate;
  return {
    cycleId: cycle.id,
    usage,
    usageAmount,
    serviceFee: tariff.serviceFee,
    tax,
    total: pretax + tax,
    estimated: cycle.source === "estimated",
  };
}

export type ComplianceKind =
  | "spill-plan"
  | "stormwater"
  | "waste-hauler"
  | "fuel-inspection"
  | "water-sample";

export interface ComplianceObligation {
  id: Id;
  kind: ComplianceKind;
  title: string;
  authority: string;
  permitNumber: string;
  owner: string;
  cadenceDays: number;
  lastCompletedAt?: string;
  dueAt: string;
  evidenceRequired: string[];
  evidenceReceived: string[];
  correctiveAction?: string;
  status: EvidenceStatus;
}

export interface EnvironmentalEvent {
  id: Id;
  occurredAt: string;
  location: string;
  category: "spill" | "sheen" | "discharge" | "wildlife" | "waste";
  material: string;
  estimatedQuantity: number;
  unit: "gallon" | "quart" | "pound" | "unknown";
  containedAt?: string;
  notifications: { agency: string; reference: string; notifiedAt: string }[];
  actions: string[];
  closedAt?: string;
  status: "observed" | "contained" | "reported" | "closed";
}

export function obligationStatus(
  item: ComplianceObligation,
  today: string,
): EvidenceStatus {
  if (item.status === "rejected") return "rejected";
  if (item.dueAt < today) return "expired";
  if (!item.evidenceReceived.length) return "missing";
  if (
    item.evidenceRequired.every((name) => item.evidenceReceived.includes(name))
  )
    return "verified";
  return "submitted";
}

export function environmentalEventIssues(
  event: EnvironmentalEvent,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!event.location.trim())
    issues.push({ field: "location", message: "Event location is required." });
  if (!event.material.trim())
    issues.push({
      field: "material",
      message: "Material or observation is required.",
    });
  if (event.estimatedQuantity < 0)
    issues.push({
      field: "estimatedQuantity",
      message: "Quantity cannot be negative.",
    });
  if (!event.actions.length)
    issues.push({
      field: "actions",
      message: "Record at least one response action.",
    });
  if (event.status === "closed" && !event.closedAt)
    issues.push({
      field: "closedAt",
      message: "Closed events require a closure time.",
    });
  if (event.status === "reported" && !event.notifications.length)
    issues.push({
      field: "notifications",
      message: "Reported events require an agency notification.",
    });
  return issues;
}

export interface InsuranceCertificate {
  id: Id;
  holderType: "customer" | "vendor";
  holderName: string;
  policyType: "watercraft" | "general-liability" | "workers-comp" | "pollution";
  carrier: string;
  policyNumber: string;
  effectiveAt: string;
  expiresAt: string;
  liabilityLimit: number;
  requiredLimit: number;
  additionalInsured: boolean;
  additionalInsuredRequired: boolean;
  documentName: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  status: EvidenceStatus;
}

export function certificateIssues(
  certificate: InsuranceCertificate,
  today: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!certificate.holderName.trim())
    issues.push({
      field: "holderName",
      message: "Certificate holder is required.",
    });
  if (!certificate.carrier.trim())
    issues.push({
      field: "carrier",
      message: "Insurance carrier is required.",
    });
  if (!certificate.policyNumber.trim())
    issues.push({
      field: "policyNumber",
      message: "Policy number is required.",
    });
  if (!certificate.documentName.trim())
    issues.push({
      field: "documentName",
      message: "Certificate document is required.",
    });
  if (certificate.expiresAt <= certificate.effectiveAt)
    issues.push({
      field: "expiresAt",
      message: "Expiration must follow effective date.",
    });
  if (certificate.expiresAt < today)
    issues.push({ field: "expiresAt", message: "Certificate has expired." });
  if (certificate.liabilityLimit < certificate.requiredLimit)
    issues.push({
      field: "liabilityLimit",
      message: "Liability limit is below the marina requirement.",
    });
  if (certificate.additionalInsuredRequired && !certificate.additionalInsured)
    issues.push({
      field: "additionalInsured",
      message: "Marina must be listed as additional insured.",
    });
  return issues;
}

export function certificateStatus(
  certificate: InsuranceCertificate,
  today: string,
): EvidenceStatus {
  if (certificate.rejectionReason) return "rejected";
  if (certificate.expiresAt < today) return "expired";
  if (!certificate.documentName) return "missing";
  if (certificate.verifiedAt) return "verified";
  return "submitted";
}

export interface CertificateRenewalTask {
  certificateId: Id;
  holderName: string;
  policyType: InsuranceCertificate["policyType"];
  expiresAt: string;
  daysRemaining: number;
  urgency: "monitor" | "request" | "escalate" | "expired";
  nextAction: string;
  blocksOperations: boolean;
}

export function certificateRenewalQueue(
  certificates: InsuranceCertificate[],
  today: string,
  warningDays = 45,
): CertificateRenewalTask[] {
  const todayTime = Date.parse(`${today}T12:00:00Z`);
  return certificates
    .map((certificate) => {
      const daysRemaining = Math.ceil(
        (Date.parse(`${certificate.expiresAt}T12:00:00Z`) - todayTime) /
          86_400_000,
      );
      const status = certificateStatus(certificate, today);
      const urgency =
        daysRemaining < 0
          ? "expired"
          : daysRemaining <= 7
            ? "escalate"
            : daysRemaining <= warningDays
              ? "request"
              : "monitor";
      const deficiencies = certificateIssues(certificate, today);
      const blocksOperations =
        status === "expired" ||
        deficiencies.some(
          (issue) =>
            issue.field === "liabilityLimit" ||
            issue.field === "additionalInsured",
        );
      return {
        certificateId: certificate.id,
        holderName: certificate.holderName,
        policyType: certificate.policyType,
        expiresAt: certificate.expiresAt,
        daysRemaining,
        urgency,
        blocksOperations,
        nextAction:
          urgency === "expired"
            ? "Suspend access and request replacement evidence."
            : deficiencies.length
              ? `Resolve ${deficiencies.length} coverage exception(s).`
              : urgency === "escalate"
                ? "Call holder and send final expiry notice."
                : urgency === "request"
                  ? "Send renewal evidence request."
                  : "Continue scheduled monitoring.",
      } satisfies CertificateRenewalTask;
    })
    .filter((task) => task.urgency !== "monitor" || task.blocksOperations)
    .sort(
      (a, b) =>
        a.daysRemaining - b.daysRemaining ||
        a.holderName.localeCompare(b.holderName),
    );
}

export interface ShiftHandoffItem {
  id: Id;
  area: "dock" | "fuel" | "yard" | "office" | "service";
  priority: "routine" | "important" | "urgent";
  summary: string;
  detail: string;
  owner: string;
  dueAt?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface ShiftHandoff {
  id: Id;
  station: string;
  outgoingLead: string;
  incomingLead: string;
  shiftEndedAt: string;
  weatherNote: string;
  cashDrawerVariance?: number;
  fuelEmergencyStopTested: boolean;
  gatesSecured: boolean;
  items: ShiftHandoffItem[];
  signedByOutgoingAt?: string;
  signedByIncomingAt?: string;
  status: "draft" | "offered" | "accepted" | "closed";
}

export function handoffIssues(handoff: ShiftHandoff): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!handoff.outgoingLead.trim())
    issues.push({
      field: "outgoingLead",
      message: "Outgoing lead is required.",
    });
  if (!handoff.incomingLead.trim())
    issues.push({
      field: "incomingLead",
      message: "Incoming lead is required.",
    });
  if (!handoff.weatherNote.trim())
    issues.push({
      field: "weatherNote",
      message: "Weather and water conditions are required.",
    });
  if (!handoff.fuelEmergencyStopTested)
    issues.push({
      field: "fuelEmergencyStopTested",
      message: "Fuel emergency stop check is required.",
    });
  if (handoff.items.some((item) => !item.summary.trim()))
    issues.push({
      field: "items",
      message: "Every handoff item needs a summary.",
    });
  if (handoff.status === "accepted" && !handoff.signedByIncomingAt)
    issues.push({
      field: "signedByIncomingAt",
      message: "Incoming lead must acknowledge the handoff.",
    });
  return issues;
}

export function unresolvedHandoffItems(
  handoff: ShiftHandoff,
): ShiftHandoffItem[] {
  return handoff.items
    .filter((item) => !item.resolvedAt)
    .sort((a, b) => {
      const rank = { urgent: 0, important: 1, routine: 2 };
      return (
        rank[a.priority] - rank[b.priority] ||
        (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999")
      );
    });
}

export interface VendorProfile {
  id: Id;
  name: string;
  email: string;
  phone: string;
  category: string;
  paymentTermsDays: number;
  minimumOrder: number;
  leadTimeDays: number;
  approved: boolean;
  insuranceCertificateId?: Id;
}

export interface PurchaseRequestLine {
  id: Id;
  description: string;
  sku: string;
  quantity: number;
  unitCost: number;
  taxable: boolean;
  receivedQuantity: number;
}

export interface VendorPurchase {
  id: Id;
  number: string;
  vendorId: Id;
  requestedBy: string;
  costCenter: "dock" | "yard" | "service" | "fuel" | "administration";
  requestedAt: string;
  neededAt: string;
  shipping: number;
  taxRate: number;
  lines: PurchaseRequestLine[];
  approvalLimit: number;
  approvedBy?: string;
  submittedAt?: string;
  receivedAt?: string;
  note: string;
  status:
    "draft" | "approval" | "ordered" | "partial" | "received" | "cancelled";
}

export function purchaseSubtotal(purchase: VendorPurchase): number {
  return purchase.lines.reduce(
    (sum, line) => sum + line.quantity * line.unitCost,
    0,
  );
}

export function purchaseTotal(purchase: VendorPurchase): number {
  const tax = purchase.lines.reduce(
    (sum, line) =>
      sum +
      (line.taxable ? line.quantity * line.unitCost * purchase.taxRate : 0),
    0,
  );
  return purchaseSubtotal(purchase) + tax + purchase.shipping;
}

export function purchaseIssues(
  purchase: VendorPurchase,
  vendors: VendorProfile[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const vendor = vendors.find((item) => item.id === purchase.vendorId);
  if (!vendor)
    issues.push({ field: "vendorId", message: "Select a known vendor." });
  if (vendor && !vendor.approved)
    issues.push({
      field: "vendorId",
      message: "Vendor is not approved for purchasing.",
    });
  if (!purchase.lines.length)
    issues.push({
      field: "lines",
      message: "Purchase requires at least one line.",
    });
  if (purchase.lines.some((line) => !line.description.trim()))
    issues.push({ field: "lines", message: "Every line needs a description." });
  if (purchase.lines.some((line) => line.quantity <= 0))
    issues.push({
      field: "lines",
      message: "Line quantities must be positive.",
    });
  if (purchase.lines.some((line) => line.unitCost < 0))
    issues.push({ field: "lines", message: "Unit costs cannot be negative." });
  if (purchase.neededAt < purchase.requestedAt.slice(0, 10))
    issues.push({
      field: "neededAt",
      message: "Needed date cannot precede request.",
    });
  if (vendor && purchaseTotal(purchase) < vendor.minimumOrder)
    issues.push({
      field: "lines",
      message: `Vendor minimum order is $${vendor.minimumOrder.toFixed(2)}.`,
    });
  if (purchaseTotal(purchase) > purchase.approvalLimit && !purchase.approvedBy)
    issues.push({
      field: "approvedBy",
      message: "Purchase exceeds requester approval limit.",
    });
  return issues;
}

export function deriveReceivingStatus(
  purchase: VendorPurchase,
): VendorPurchase["status"] {
  if (
    purchase.status === "draft" ||
    purchase.status === "approval" ||
    purchase.status === "cancelled"
  )
    return purchase.status;
  const ordered = purchase.lines.reduce((sum, line) => sum + line.quantity, 0);
  const received = purchase.lines.reduce(
    (sum, line) => sum + line.receivedQuantity,
    0,
  );
  if (received >= ordered) return "received";
  if (received > 0) return "partial";
  return "ordered";
}

export function expectedVendorDelivery(
  purchase: VendorPurchase,
  vendor: VendorProfile,
  holidays: string[] = [],
): string {
  const start = new Date(purchase.submittedAt ?? purchase.requestedAt);
  let businessDays = vendor.leadTimeDays;
  while (businessDays > 0) {
    start.setUTCDate(start.getUTCDate() + 1);
    const date = start.toISOString().slice(0, 10);
    const weekday = start.getUTCDay();
    if (weekday !== 0 && weekday !== 6 && !holidays.includes(date))
      businessDays -= 1;
  }
  return start.toISOString().slice(0, 10);
}

export function purchaseReceiptProgress(purchase: VendorPurchase): number {
  const ordered = purchase.lines.reduce((sum, line) => sum + line.quantity, 0);
  if (!ordered) return 0;
  const received = purchase.lines.reduce(
    (sum, line) => sum + Math.min(line.quantity, line.receivedQuantity),
    0,
  );
  return Math.round((received / ordered) * 100);
}

export interface PortalServiceRequest {
  id: Id;
  customerName: string;
  vesselName: string;
  category:
    "dock" | "mechanical" | "electrical" | "cleaning" | "launch" | "billing";
  subject: string;
  description: string;
  preferredStart: string;
  preferredEnd: string;
  permissionToBoard: boolean;
  keyLocation: string;
  spendingLimit: number;
  attachments: string[];
  messages: {
    id: Id;
    author: string;
    body: string;
    at: string;
    visibility: "customer" | "staff";
  }[];
  assignedTeam?: string;
  estimateAmount?: number;
  authorizedAt?: string;
  completedAt?: string;
  status:
    | "submitted"
    | "triage"
    | "estimate"
    | "authorized"
    | "scheduled"
    | "complete"
    | "cancelled";
}

export function portalRequestIssues(
  request: PortalServiceRequest,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!request.subject.trim())
    issues.push({ field: "subject", message: "Request subject is required." });
  if (request.description.trim().length < 20)
    issues.push({
      field: "description",
      message: "Describe the request in at least 20 characters.",
    });
  if (request.preferredEnd < request.preferredStart)
    issues.push({
      field: "preferredEnd",
      message: "Preferred end cannot precede start.",
    });
  if (request.permissionToBoard && !request.keyLocation.trim())
    issues.push({
      field: "keyLocation",
      message: "Provide key or access instructions.",
    });
  if (request.spendingLimit < 0)
    issues.push({
      field: "spendingLimit",
      message: "Spending limit cannot be negative.",
    });
  if (
    request.estimateAmount &&
    request.estimateAmount > request.spendingLimit &&
    !request.authorizedAt
  )
    issues.push({
      field: "authorizedAt",
      message: "Estimate exceeds portal spending limit.",
    });
  return issues;
}

export function nextPortalStatuses(
  request: PortalServiceRequest,
): PortalServiceRequest["status"][] {
  const transitions: Record<
    PortalServiceRequest["status"],
    PortalServiceRequest["status"][]
  > = {
    submitted: ["triage", "cancelled"],
    triage: ["estimate", "scheduled", "cancelled"],
    estimate: ["authorized", "cancelled"],
    authorized: ["scheduled", "cancelled"],
    scheduled: ["complete", "cancelled"],
    complete: [],
    cancelled: [],
  };
  return transitions[request.status];
}

export interface WorkflowSnapshot {
  haulOutJobs: HaulOutJob[];
  yardBays: YardBay[];
  guestArrivals: GuestArrival[];
  meterCycles: MeterCycle[];
  obligations: ComplianceObligation[];
  environmentalEvents: EnvironmentalEvent[];
  certificates: InsuranceCertificate[];
  handoffs: ShiftHandoff[];
  vendors: VendorProfile[];
  purchases: VendorPurchase[];
  serviceRequests: PortalServiceRequest[];
  updatedAt: string;
}

export const initialWorkflowSnapshot: WorkflowSnapshot = {
  haulOutJobs: [
    {
      id: "haul_301",
      vesselName: "Blue Meridian",
      customerName: "Avery Brooks",
      lengthFeet: 38,
      beamFeet: 12.5,
      weightPounds: 19200,
      requestedAt: "2026-11-28T15:00:00Z",
      liftAt: "2026-12-02T09:00:00Z",
      launchAt: "2026-12-05T14:00:00Z",
      purpose: "repair",
      services: ["pressure wash", "electrical"],
      blockingNotes: [],
      status: "ready",
    },
  ],
  yardBays: [
    {
      id: "bay_a12",
      code: "A-12",
      zone: "service",
      maxLengthFeet: 45,
      maxBeamFeet: 16,
      surface: "concrete",
      power: true,
      water: true,
    },
    {
      id: "bay_a14",
      code: "A-14",
      zone: "wash",
      maxLengthFeet: 55,
      maxBeamFeet: 18,
      surface: "concrete",
      power: false,
      water: true,
    },
    {
      id: "bay_b03",
      code: "B-03",
      zone: "storage",
      maxLengthFeet: 40,
      maxBeamFeet: 14,
      surface: "gravel",
      power: true,
      water: false,
    },
  ],
  guestArrivals: [
    {
      id: "guest_201",
      confirmation: "TR-10482",
      contact: {
        name: "Jordan Lee",
        email: "jordan@example.invalid",
        phone: "555-0148",
        emergencyName: "Morgan Lee",
        emergencyPhone: "555-0191",
      },
      vessel: {
        name: "North Star",
        registration: "DEMO-4821",
        lengthFeet: 34,
        beamFeet: 11.2,
        draftFeet: 4.5,
        shorePower: "30a",
        homePort: "Annapolis",
      },
      arrivalDate: "2026-12-02",
      departureDate: "2026-12-06",
      eta: "15:30",
      assignedSlip: "B-14",
      vehiclePlate: "DEMO42",
      accessibilityNeeds: "",
      petCount: 1,
      agreementAccepted: true,
      insuranceConfirmed: false,
      balanceDue: 268,
      checklist: [
        {
          id: "check_agreement",
          label: "Dockage agreement",
          done: true,
          required: true,
        },
        {
          id: "check_insurance",
          label: "Insurance evidence",
          done: false,
          required: true,
        },
        {
          id: "check_arrival",
          label: "Arrival instructions sent",
          done: true,
          required: true,
        },
        {
          id: "check_gate",
          label: "Gate code prepared",
          done: false,
          required: false,
        },
      ],
      status: "active",
    },
  ],
  meterCycles: [
    {
      id: "cycle_901",
      accountName: "Jordan Lee",
      slipCode: "B-14",
      meterSerial: "EL-B14-009",
      utility: "electric",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      openingReading: 1284.2,
      closingReading: 1341.8,
      multiplier: 1,
      source: "photo",
      photoReference: "meter-b14-nov.jpg",
      note: "Display clear.",
      status: "review",
    },
  ],
  obligations: [
    {
      id: "ob_1",
      kind: "fuel-inspection",
      title: "Monthly fuel island inspection",
      authority: "State fire marshal",
      permitNumber: "DEMO-FI-22",
      owner: "River Patel",
      cadenceDays: 30,
      lastCompletedAt: "2026-10-30",
      dueAt: "2026-11-30",
      evidenceRequired: ["checklist", "photos"],
      evidenceReceived: ["checklist"],
      status: "submitted",
    },
    {
      id: "ob_2",
      kind: "stormwater",
      title: "Quarterly stormwater observation",
      authority: "County environmental office",
      permitNumber: "DEMO-SW-18",
      owner: "Morgan Price",
      cadenceDays: 90,
      lastCompletedAt: "2026-09-01",
      dueAt: "2026-12-01",
      evidenceRequired: ["field-log"],
      evidenceReceived: [],
      status: "missing",
    },
  ],
  environmentalEvents: [],
  certificates: [
    {
      id: "cert_1",
      holderType: "vendor",
      holderName: "Coastal Marine Supply",
      policyType: "general-liability",
      carrier: "Demo Mutual",
      policyNumber: "GL-DEMO-882",
      effectiveAt: "2026-01-01",
      expiresAt: "2026-12-31",
      liabilityLimit: 2000000,
      requiredLimit: 1000000,
      additionalInsured: true,
      additionalInsuredRequired: true,
      documentName: "coastal-2026.pdf",
      verifiedBy: "Morgan Price",
      verifiedAt: "2026-01-03T14:00:00Z",
      status: "verified",
    },
  ],
  handoffs: [
    {
      id: "handoff_11",
      station: "Harbor office",
      outgoingLead: "Morgan Price",
      incomingLead: "River Patel",
      shiftEndedAt: "2026-11-29T15:00:00Z",
      weatherNote: "NW 12 kt, falling tide; gusts expected after 18:00.",
      cashDrawerVariance: 0,
      fuelEmergencyStopTested: true,
      gatesSecured: true,
      items: [
        {
          id: "hi_1",
          area: "dock",
          priority: "urgent",
          summary: "B-14 pedestal trips",
          detail: "Guest arriving 15:30; electrician notified.",
          owner: "River Patel",
          dueAt: "2026-11-29T15:00:00Z",
        },
        {
          id: "hi_2",
          area: "yard",
          priority: "important",
          summary: "Travel lift sling inspection",
          detail: "Tag replacement is in service office.",
          owner: "Casey Ford",
          dueAt: "2026-11-30T08:00:00Z",
        },
      ],
      signedByOutgoingAt: "2026-11-29T14:55:00Z",
      status: "offered",
    },
  ],
  vendors: [
    {
      id: "vendor_coastal",
      name: "Coastal Marine Supply",
      email: "orders@example.invalid",
      phone: "555-0118",
      category: "parts",
      paymentTermsDays: 30,
      minimumOrder: 100,
      leadTimeDays: 2,
      approved: true,
      insuranceCertificateId: "cert_1",
    },
    {
      id: "vendor_lift",
      name: "Harbor Lift Services",
      email: "dispatch@example.invalid",
      phone: "555-0132",
      category: "equipment",
      paymentTermsDays: 15,
      minimumOrder: 250,
      leadTimeDays: 5,
      approved: true,
    },
  ],
  purchases: [
    {
      id: "purchase_77",
      number: "PO-2026-077",
      vendorId: "vendor_coastal",
      requestedBy: "Casey Ford",
      costCenter: "service",
      requestedAt: "2026-11-29T09:00:00Z",
      neededAt: "2026-12-03",
      shipping: 24,
      taxRate: 0.0725,
      lines: [
        {
          id: "pl_1",
          description: "Raw-water impeller",
          sku: "ENG-IMP-100",
          quantity: 8,
          unitCost: 24,
          taxable: true,
          receivedQuantity: 0,
        },
        {
          id: "pl_2",
          description: "Shaft zinc 1.25 inch",
          sku: "HUL-ZNC-220",
          quantity: 12,
          unitCost: 18.5,
          taxable: true,
          receivedQuantity: 4,
        },
      ],
      approvalLimit: 1000,
      approvedBy: "Dana Harbor",
      submittedAt: "2026-11-29T10:00:00Z",
      note: "Replenish service stock.",
      status: "partial",
    },
  ],
  serviceRequests: [
    {
      id: "request_44",
      customerName: "Jordan Lee",
      vesselName: "North Star",
      category: "electrical",
      subject: "Shore power breaker trips",
      description:
        "Breaker opens after approximately ten minutes with charger and water heater running.",
      preferredStart: "2026-12-03",
      preferredEnd: "2026-12-05",
      permissionToBoard: true,
      keyLocation: "Office lockbox 4",
      spendingLimit: 450,
      attachments: ["pedestal-label.jpg"],
      messages: [
        {
          id: "msg_1",
          author: "Jordan Lee",
          body: "The issue started at our previous marina.",
          at: "2026-11-29T08:20:00Z",
          visibility: "customer",
        },
      ],
      assignedTeam: "Electrical",
      estimateAmount: 185,
      status: "estimate",
    },
  ],
  updatedAt: "2026-11-29T12:00:00Z",
};
