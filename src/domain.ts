export type Id = string;
export type SlipStatus =
  | "available"
  | "occupied"
  | "reserved"
  | "maintenance";
export type ReservationStatus =
  | "inquiry"
  | "confirmed"
  | "checked-in"
  | "completed"
  | "cancelled";
export type WorkStatus =
  | "new"
  | "scheduled"
  | "in-progress"
  | "waiting-parts"
  | "complete";
export type InvoiceStatus =
  | "draft"
  | "sent"
  | "partial"
  | "paid"
  | "overdue"
  | "void";

export interface Customer {
  id: Id;
  name: string;
  email: string;
  phone: string;
  notes: string;
  createdAt: string;
}

export interface Boat {
  id: Id;
  customerId: Id;
  name: string;
  registration: string;
  make: string;
  model: string;
  year: number;
  lengthFt: number;
  beamFt: number;
  draftFt: number;
  power:
    | "sail"
    | "power"
    | "electric";
}

export interface Slip {
  id: Id;
  dock: string;
  number: string;
  lengthFt: number;
  maxBeamFt: number;
  maxDraftFt: number;
  shorePower:
    | "30A"
    | "50A"
    | "100A"
    | "none";
  nightlyRate: number;
  status: SlipStatus;
  notes: string;
}

export interface Reservation {
  id: Id;
  boatId: Id;
  slipId: Id;
  startDate: string;
  endDate: string;
  status: ReservationStatus;
  source:
    | "phone"
    | "walk-in"
    | "web"
    | "returning";
  notes: string;
  createdAt: string;
}

export interface WaitlistEntry {
  id: Id;
  customerId: Id;
  boatId: Id;
  desiredStart: string;
  desiredEnd: string;
  minLengthFt: number;
  priority:
    | "normal"
    | "returning"
    | "emergency";
  status:
    | "waiting"
    | "offered"
    | "booked"
    | "closed";
  createdAt: string;
}

export interface WorkOrder {
  id: Id;
  boatId: Id;
  title: string;
  description: string;
  assignedTo: string;
  status: WorkStatus;
  priority:
    | "low"
    | "normal"
    | "high"
    | "urgent";
  estimateHours: number;
  laborHours: number;
  partsTotal: number;
  dueDate: string;
  createdAt: string;
}

export interface FuelSale {
  id: Id;
  boatId?: Id;
  customerId?: Id;
  soldAt: string;
  fuelType:
    | "gasoline"
    | "diesel";
  gallons: number;
  pricePerGallon: number;
  pump: string;
  paymentMethod:
    | "cash"
    | "card"
    | "account";
}

export interface InvoiceLine {
  id: Id;
  description: string;
  quantity: number;
  unitPrice: number;
  taxable: boolean;
}

export interface Payment {
  id: Id;
  invoiceId: Id;
  amount: number;
  paidAt: string;
  method:
    | "cash"
    | "card"
    | "check"
    | "bank";
  reference: string;
}

export interface Invoice {
  id: Id;
  customerId: Id;
  number: string;
  issuedAt: string;
  dueAt: string;
  status: InvoiceStatus;
  taxRate: number;
  lines: InvoiceLine[];
  notes: string;
}

export interface AuditEvent {
  id: Id;
  at: string;
  actor: string;
  action: string;
  entity: string;
  entityId: Id;
  summary: string;
}

export interface MarinaSettings {
  marinaName: string;
  timezone: string;
  currency: "USD";
  defaultTaxRate: number;
  laborRate: number;
  reservationLeadDays: number;
  cancellationHours: number;
}

export interface MarinaData {
  customers: Customer[];
  boats: Boat[];
  slips: Slip[];
  reservations: Reservation[];
  waitlist: WaitlistEntry[];
  workOrders: WorkOrder[];
  fuelSales: FuelSale[];
  invoices: Invoice[];
  payments: Payment[];
  audit: AuditEvent[];
  settings: MarinaSettings;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export const uid = (
  prefix: string,
): Id =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const dateOnly = (
  date: Date,
): string =>
  date
    .toISOString()
    .slice(0, 10);

export const money = (
  amount: number,
): string =>
  new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",
      currency: "USD",
    },
  ).format(amount);

export const daysBetween =
  (
    start: string,
    end: string,
  ): number =>
    Math.max(
      0,
      Math.ceil(
        (new Date(
          `${end}T12:00:00`,
        ).getTime() -
          new Date(
            `${start}T12:00:00`,
          ).getTime()) /
          86_400_000,
      ),
    );

export const rangesOverlap =
  (
    aStart: string,
    aEnd: string,
    bStart: string,
    bEnd: string,
  ): boolean =>
    aStart < bEnd &&
    bStart < aEnd;

export function boatFitsSlip(
  boat: Boat,
  slip: Slip,
): boolean {
  return (
    boat.lengthFt <=
      slip.lengthFt &&
    boat.beamFt <=
      slip.maxBeamFt &&
    boat.draftFt <=
      slip.maxDraftFt
  );
}

export function reservationIssues(
  candidate: Pick<
    Reservation,
    | "boatId"
    | "slipId"
    | "startDate"
    | "endDate"
  >,
  data: MarinaData,
  excludingId?: Id,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  const boat =
    data.boats.find(
      (item) =>
        item.id ===
        candidate.boatId,
    );
  const slip =
    data.slips.find(
      (item) =>
        item.id ===
        candidate.slipId,
    );
  if (!boat)
    issues.push({
      field: "boatId",
      message:
        "Select a valid boat.",
    });
  if (!slip)
    issues.push({
      field: "slipId",
      message:
        "Select a valid slip.",
    });
  if (
    !candidate.startDate
  )
    issues.push({
      field: "startDate",
      message:
        "Arrival is required.",
    });
  if (!candidate.endDate)
    issues.push({
      field: "endDate",
      message:
        "Departure is required.",
    });
  if (
    candidate.startDate &&
    candidate.endDate &&
    candidate.endDate <=
      candidate.startDate
  ) {
    issues.push({
      field: "endDate",
      message:
        "Departure must be after arrival.",
    });
  }
  if (
    boat &&
    slip &&
    !boatFitsSlip(
      boat,
      slip,
    )
  ) {
    issues.push({
      field: "slipId",
      message:
        "Boat dimensions exceed this slip’s limits.",
    });
  }
  if (
    slip?.status ===
    "maintenance"
  ) {
    issues.push({
      field: "slipId",
      message:
        "Slip is unavailable during maintenance.",
    });
  }
  const collision =
    data.reservations.find(
      (reservation) =>
        reservation.id !==
          excludingId &&
        reservation.slipId ===
          candidate.slipId &&
        ![
          "cancelled",
          "completed",
        ].includes(
          reservation.status,
        ) &&
        rangesOverlap(
          candidate.startDate,
          candidate.endDate,
          reservation.startDate,
          reservation.endDate,
        ),
    );
  if (collision)
    issues.push({
      field: "slipId",
      message: `Conflicts with reservation ${collision.id}.`,
    });
  return issues;
}

export const invoiceSubtotal =
  (
    invoice: Invoice,
  ): number =>
    invoice.lines.reduce(
      (sum, line) =>
        sum +
        line.quantity *
          line.unitPrice,
      0,
    );

export const invoiceTax =
  (
    invoice: Invoice,
  ): number =>
    invoice.lines.reduce(
      (sum, line) =>
        sum +
        (line.taxable
          ? line.quantity *
            line.unitPrice *
            invoice.taxRate
          : 0),
      0,
    );

export const invoiceTotal =
  (
    invoice: Invoice,
  ): number =>
    invoiceSubtotal(
      invoice,
    ) +
    invoiceTax(invoice);

export const invoicePaid =
  (
    invoice: Invoice,
    payments: Payment[],
  ): number =>
    payments
      .filter(
        (payment) =>
          payment.invoiceId ===
          invoice.id,
      )
      .reduce(
        (sum, payment) =>
          sum +
          payment.amount,
        0,
      );

export const invoiceBalance =
  (
    invoice: Invoice,
    payments: Payment[],
  ): number =>
    Math.max(
      0,
      invoiceTotal(
        invoice,
      ) -
        invoicePaid(
          invoice,
          payments,
        ),
    );

export function recomputeInvoiceStatus(
  invoice: Invoice,
  payments: Payment[],
  today = dateOnly(
    new Date(),
  ),
): InvoiceStatus {
  if (
    invoice.status ===
      "void" ||
    invoice.status ===
      "draft"
  )
    return invoice.status;
  const paid =
    invoicePaid(
      invoice,
      payments,
    );
  if (
    paid >=
    invoiceTotal(
      invoice,
    ) -
      0.005
  )
    return "paid";
  if (paid > 0)
    return "partial";
  if (
    invoice.dueAt < today
  )
    return "overdue";
  return "sent";
}

export function occupancyForDate(
  data: MarinaData,
  date: string,
): number {
  const usable =
    data.slips.filter(
      (slip) =>
        slip.status !==
        "maintenance",
    ).length;
  if (!usable) return 0;
  const occupied =
    new Set(
      data.reservations
        .filter(
          (
            reservation,
          ) =>
            ![
              "cancelled",
              "completed",
            ].includes(
              reservation.status,
            ),
        )
        .filter(
          (
            reservation,
          ) =>
            reservation.startDate <=
              date &&
            date <
              reservation.endDate,
        )
        .map(
          (
            reservation,
          ) =>
            reservation.slipId,
        ),
    ).size;
  return (
    occupied / usable
  );
}

export function fuelSaleTotal(
  sale: FuelSale,
): number {
  return (
    sale.gallons *
    sale.pricePerGallon
  );
}
