import {
  boatFitsSlip,
  daysBetween,
  invoiceBalance,
  invoiceTotal,
  rangesOverlap,
  type Boat,
  type Id,
  type Invoice,
  type MarinaData,
  type Payment,
  type Reservation,
  type Slip,
  type ValidationIssue,
} from "./domain";
import {
  applyReportFilter,
  changedFields,
  stableChecksum,
  type AuditRevision,
  type ImportPlan,
  type ImportResult,
  type Notification,
  type ReportDefinition,
  type Role,
} from "./advanced";

export type WorkflowEntity =
  | "reservation"
  | "work-order"
  | "purchase-order"
  | "incident"
  | "invoice"
  | "waitlist-offer"
  | "yard-movement";
export interface TransitionRule {
  entity: WorkflowEntity;
  from: string;
  to: string;
  roles: Role[];
  requiresReason?: boolean;
  guards?: string[];
  sideEffects?: string[];
}
export interface TransitionRequest {
  entity: WorkflowEntity;
  entityId: Id;
  from: string;
  to: string;
  role: Role;
  reason?: string;
  context: Record<
    string,
    unknown
  >;
}
export interface TransitionResult {
  allowed: boolean;
  issues: ValidationIssue[];
  sideEffects: string[];
  rule?: TransitionRule;
}
export interface RepositoryRecord {
  id: Id;
  createdAt: string;
  updatedAt: string;
  version: number;
}
export interface PageRequest {
  page: number;
  pageSize: number;
  search?: string;
  sort?: {
    key: string;
    direction:
      "asc" | "desc";
  };
  filters?: {
    key: string;
    value: unknown;
  }[];
}
export interface PageResult<
  T,
> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}
export interface OccupancyCell {
  slipId: Id;
  date: string;
  state:
    | "open"
    | "reserved"
    | "occupied"
    | "maintenance"
    | "contract";
  sourceId?: Id;
  label?: string;
}
export interface ConflictSuggestion {
  kind:
    | "alternate-slip"
    | "date-shift"
    | "split-stay"
    | "waitlist";
  score: number;
  title: string;
  details: string;
  slipId?: Id;
  startDate?: string;
  endDate?: string;
}
export interface AgingSummary {
  asOf: string;
  buckets: Record<
    | "current"
    | "1-30"
    | "31-60"
    | "61-90"
    | "90+",
    {
      count: number;
      balance: number;
    }
  >;
  total: number;
}
export interface MarinaKpis {
  occupancy: number;
  arrivals: number;
  departures: number;
  openWorkOrders: number;
  overdueInvoices: number;
  receivables: number;
  fuelGallons: number;
  fuelRevenue: number;
  waitlistDemand: number;
}
export interface ImportSchema<
  T extends object,
> {
  entity: ImportPlan["entity"];
  columns: {
    [K in keyof T]?: {
      required?: boolean;
      parse: (
        value: string,
      ) => T[K];
      validate?: (
        value: T[K],
        row: Partial<T>,
      ) =>
        | string
        | undefined;
    };
  };
  identity: (
    row: Partial<T>,
  ) => string;
}
export interface UndoCommand<
  T,
> {
  id: Id;
  label: string;
  appliedAt: string;
  actorId: Id;
  before: T;
  after: T;
  apply: (
    value: T,
  ) => void;
  expiresAt: string;
}

export const transitionRules: TransitionRule[] =
  [
    {
      entity:
        "reservation",
      from: "inquiry",
      to: "confirmed",
      roles: [
        "administrator",
        "harbor-master",
      ],
      guards: [
        "valid-dates",
        "slip-fit",
        "no-conflict",
      ],
      sideEffects: [
        "audit",
        "confirmation-notification",
      ],
    },
    {
      entity:
        "reservation",
      from: "confirmed",
      to: "checked-in",
      roles: [
        "administrator",
        "harbor-master",
      ],
      guards: [
        "arrival-window",
        "documents-current",
      ],
      sideEffects: [
        "audit",
        "occupy-slip",
      ],
    },
    {
      entity:
        "reservation",
      from: "checked-in",
      to: "completed",
      roles: [
        "administrator",
        "harbor-master",
      ],
      guards: [
        "departure-recorded",
      ],
      sideEffects: [
        "audit",
        "release-slip",
        "draft-invoice",
      ],
    },
    {
      entity:
        "reservation",
      from: "inquiry",
      to: "cancelled",
      roles: [
        "administrator",
        "harbor-master",
      ],
      requiresReason: true,
      sideEffects: [
        "audit",
      ],
    },
    {
      entity:
        "reservation",
      from: "confirmed",
      to: "cancelled",
      roles: [
        "administrator",
        "harbor-master",
      ],
      requiresReason: true,
      sideEffects: [
        "audit",
        "release-slip",
        "cancellation-notification",
      ],
    },
    {
      entity:
        "work-order",
      from: "new",
      to: "scheduled",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "technician-assigned",
      ],
      sideEffects: [
        "audit",
        "technician-notification",
      ],
    },
    {
      entity:
        "work-order",
      from: "scheduled",
      to: "in-progress",
      roles: [
        "administrator",
        "service-manager",
        "technician",
      ],
      guards: [
        "estimate-approved-or-not-required",
      ],
      sideEffects: [
        "audit",
        "start-labor-prompt",
      ],
    },
    {
      entity:
        "work-order",
      from: "in-progress",
      to: "waiting-parts",
      roles: [
        "administrator",
        "service-manager",
        "technician",
      ],
      requiresReason: true,
      sideEffects: [
        "audit",
        "parts-review",
      ],
    },
    {
      entity:
        "work-order",
      from: "waiting-parts",
      to: "in-progress",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "parts-available",
      ],
      sideEffects: [
        "audit",
        "technician-notification",
      ],
    },
    {
      entity:
        "work-order",
      from: "in-progress",
      to: "complete",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "labor-stopped",
        "checklist-complete",
      ],
      sideEffects: [
        "audit",
        "invoice-draft",
        "customer-notification",
      ],
    },
    {
      entity:
        "purchase-order",
      from: "draft",
      to: "submitted",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "vendor-active",
        "positive-lines",
      ],
      sideEffects: [
        "audit",
        "vendor-preview",
      ],
    },
    {
      entity:
        "purchase-order",
      from: "submitted",
      to: "partial",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "receipt-recorded",
      ],
      sideEffects: [
        "audit",
        "inventory-receipt",
      ],
    },
    {
      entity:
        "purchase-order",
      from: "submitted",
      to: "received",
      roles: [
        "administrator",
        "service-manager",
      ],
      guards: [
        "all-lines-received",
      ],
      sideEffects: [
        "audit",
        "inventory-receipt",
      ],
    },
    {
      entity: "incident",
      from: "open",
      to: "investigating",
      roles: [
        "administrator",
        "harbor-master",
        "service-manager",
      ],
      guards: [
        "owner-assigned",
      ],
      sideEffects: [
        "audit",
        "safety-notification",
      ],
    },
    {
      entity: "incident",
      from: "investigating",
      to: "closed",
      roles: [
        "administrator",
        "harbor-master",
      ],
      guards: [
        "follow-up-complete",
      ],
      sideEffects: [
        "audit",
        "retention-schedule",
      ],
    },
    {
      entity: "invoice",
      from: "draft",
      to: "sent",
      roles: [
        "administrator",
        "accounting",
      ],
      guards: [
        "positive-total",
        "customer-contact",
      ],
      sideEffects: [
        "audit",
        "invoice-notification",
      ],
    },
    {
      entity: "invoice",
      from: "sent",
      to: "void",
      roles: [
        "administrator",
        "accounting",
      ],
      requiresReason: true,
      guards: [
        "no-payments",
      ],
      sideEffects: [
        "audit",
        "void-ledger-entry",
      ],
    },
    {
      entity:
        "waitlist-offer",
      from: "open",
      to: "accepted",
      roles: [
        "administrator",
        "harbor-master",
      ],
      guards: [
        "not-expired",
        "slip-still-available",
      ],
      sideEffects: [
        "audit",
        "reservation-draft",
      ],
    },
    {
      entity:
        "waitlist-offer",
      from: "open",
      to: "declined",
      roles: [
        "administrator",
        "harbor-master",
      ],
      requiresReason: true,
      sideEffects: [
        "audit",
        "advance-waitlist",
      ],
    },
    {
      entity:
        "yard-movement",
      from: "requested",
      to: "scheduled",
      roles: [
        "administrator",
        "harbor-master",
        "service-manager",
      ],
      guards: [
        "equipment-available",
        "operator-qualified",
      ],
      sideEffects: [
        "audit",
        "operator-notification",
      ],
    },
    {
      entity:
        "yard-movement",
      from: "scheduled",
      to: "in-progress",
      roles: [
        "administrator",
        "service-manager",
        "technician",
      ],
      guards: [
        "checklist-complete",
      ],
      sideEffects: [
        "audit",
      ],
    },
    {
      entity:
        "yard-movement",
      from: "in-progress",
      to: "complete",
      roles: [
        "administrator",
        "service-manager",
        "technician",
      ],
      guards: [
        "destination-confirmed",
      ],
      sideEffects: [
        "audit",
        "update-boat-location",
      ],
    },
  ];

export function evaluateTransition(
  request: TransitionRequest,
  guards: Record<
    string,
    boolean
  >,
): TransitionResult {
  const rule =
    transitionRules.find(
      (candidate) =>
        candidate.entity ===
          request.entity &&
        candidate.from ===
          request.from &&
        candidate.to ===
          request.to,
    );
  const issues: ValidationIssue[] =
    [];
  if (!rule)
    issues.push({
      field: "to",
      message: `Transition from ${request.from} to ${request.to} is not defined.`,
    });
  if (
    rule &&
    !rule.roles.includes(
      request.role,
    )
  )
    issues.push({
      field: "role",
      message: `${request.role} cannot perform this transition.`,
    });
  if (
    rule?.requiresReason &&
    !request.reason?.trim()
  )
    issues.push({
      field: "reason",
      message:
        "A reason is required for this transition.",
    });
  for (const guard of rule?.guards ??
    [])
    if (!guards[guard])
      issues.push({
        field: guard,
        message: `Required condition “${guard}” is not satisfied.`,
      });
  return {
    allowed:
      issues.length ===
      0,
    issues,
    sideEffects:
      issues.length
        ? []
        : (rule?.sideEffects ??
          []),
    rule,
  };
}

export class MemoryRepository<
  T extends
    RepositoryRecord,
> {
  private records: Map<
    Id,
    T
  >;
  private revisions: AuditRevision<T>[] =
    [];
  constructor(
    initial: T[] = [],
  ) {
    this.records =
      new Map(
        initial.map(
          (record) => [
            record.id,
            structuredClone(
              record,
            ),
          ],
        ),
      );
  }
  list(
    request: PageRequest,
  ): PageResult<T> {
    let rows = [
      ...this.records.values(),
    ];
    if (request.search) {
      const term =
        request.search.toLowerCase();
      rows = rows.filter(
        (row) =>
          JSON.stringify(
            row,
          )
            .toLowerCase()
            .includes(
              term,
            ),
      );
    }
    for (const filter of request.filters ??
      [])
      rows = rows.filter(
        (row) =>
          (
            row as Record<
              string,
              unknown
            >
          )[
            filter.key
          ] ===
          filter.value,
      );
    if (request.sort) {
      const {
        key,
        direction,
      } = request.sort;
      rows.sort(
        (a, b) =>
          String(
            (
              a as Record<
                string,
                unknown
              >
            )[key] ?? "",
          ).localeCompare(
            String(
              (
                b as Record<
                  string,
                  unknown
                >
              )[key] ??
                "",
            ),
            undefined,
            {
              numeric: true,
            },
          ) *
          (direction ===
          "asc"
            ? 1
            : -1),
      );
    }
    const total =
      rows.length;
    const pageSize =
      Math.max(
        1,
        Math.min(
          250,
          request.pageSize,
        ),
      );
    const pages =
      Math.max(
        1,
        Math.ceil(
          total /
            pageSize,
        ),
      );
    const page =
      Math.max(
        1,
        Math.min(
          pages,
          request.page,
        ),
      );
    return {
      items:
        structuredClone(
          rows.slice(
            (page - 1) *
              pageSize,
            page *
              pageSize,
          ),
        ),
      page,
      pageSize,
      total,
      pages,
    };
  }
  get(
    id: Id,
  ): T | undefined {
    const record =
      this.records.get(
        id,
      );
    return record
      ? structuredClone(
          record,
        )
      : undefined;
  }
  create(
    record: T,
    actorId: Id,
  ): T {
    if (
      this.records.has(
        record.id,
      )
    )
      throw new Error(
        `Record ${record.id} already exists.`,
      );
    const saved =
      structuredClone(
        record,
      );
    this.records.set(
      saved.id,
      saved,
    );
    this.revisions.push({
      id: `revision_${this.revisions.length + 1}`,
      entity:
        "repository-record",
      entityId: saved.id,
      version:
        saved.version,
      at: saved.updatedAt,
      actorId,
      action: "create",
      after:
        structuredClone(
          saved,
        ),
      changedFields:
        Object.keys(
          saved,
        ),
    });
    return structuredClone(
      saved,
    );
  }
  update(
    id: Id,
    expectedVersion: number,
    patch: Partial<
      Omit<
        T,
        | "id"
        | "createdAt"
      >
    >,
    actorId: Id,
    at: string,
  ): T {
    const current =
      this.records.get(
        id,
      );
    if (!current)
      throw new Error(
        `Record ${id} was not found.`,
      );
    if (
      current.version !==
      expectedVersion
    )
      throw new Error(
        `Record ${id} changed from version ${expectedVersion} to ${current.version}. Refresh before saving.`,
      );
    const next = {
      ...current,
      ...patch,
      id,
      createdAt:
        current.createdAt,
      updatedAt: at,
      version:
        current.version +
        1,
    } as T;
    this.records.set(
      id,
      structuredClone(
        next,
      ),
    );
    this.revisions.push({
      id: `revision_${this.revisions.length + 1}`,
      entity:
        "repository-record",
      entityId: id,
      version:
        next.version,
      at,
      actorId,
      action: "update",
      before:
        structuredClone(
          current,
        ),
      after:
        structuredClone(
          next,
        ),
      changedFields:
        changedFields(
          current,
          next,
        ),
    });
    return structuredClone(
      next,
    );
  }
  delete(
    id: Id,
    expectedVersion: number,
    actorId: Id,
    at: string,
  ): void {
    const current =
      this.records.get(
        id,
      );
    if (!current)
      throw new Error(
        `Record ${id} was not found.`,
      );
    if (
      current.version !==
      expectedVersion
    )
      throw new Error(
        `Record ${id} changed before deletion.`,
      );
    this.records.delete(
      id,
    );
    this.revisions.push({
      id: `revision_${this.revisions.length + 1}`,
      entity:
        "repository-record",
      entityId: id,
      version:
        current.version +
        1,
      at,
      actorId,
      action: "delete",
      before:
        structuredClone(
          current,
        ),
      changedFields:
        Object.keys(
          current,
        ),
    });
  }
  history(
    id: Id,
  ): AuditRevision<T>[] {
    return structuredClone(
      this.revisions
        .filter(
          (revision) =>
            revision.entityId ===
            id,
        )
        .sort(
          (a, b) =>
            b.version -
            a.version,
        ),
    );
  }
  restore(
    id: Id,
    revisionId: Id,
    expectedVersion: number,
    actorId: Id,
    at: string,
  ): T {
    const current =
      this.records.get(
        id,
      );
    if (!current)
      throw new Error(
        `Record ${id} was not found.`,
      );
    if (
      current.version !==
      expectedVersion
    )
      throw new Error(
        "Record changed before restore.",
      );
    const revision =
      this.revisions.find(
        (item) =>
          item.id ===
            revisionId &&
          item.entityId ===
            id,
      );
    if (
      !revision?.before
    )
      throw new Error(
        "Selected revision has no restorable snapshot.",
      );
    const restored = {
      ...structuredClone(
        revision.before,
      ),
      version:
        current.version +
        1,
      updatedAt: at,
    } as T;
    this.records.set(
      id,
      restored,
    );
    this.revisions.push({
      id: `revision_${this.revisions.length + 1}`,
      entity:
        "repository-record",
      entityId: id,
      version:
        restored.version,
      at,
      actorId,
      action: "restore",
      before:
        structuredClone(
          current,
        ),
      after:
        structuredClone(
          restored,
        ),
      changedFields:
        changedFields(
          current,
          restored,
        ),
      reason: `Restored ${revisionId}`,
    });
    return structuredClone(
      restored,
    );
  }
}

export function occupancyMatrix(
  data: MarinaData,
  dates: string[],
  contracts: {
    id: Id;
    slipId?: Id;
    startDate: string;
    endDate: string;
    state: string;
  }[] = [],
): OccupancyCell[] {
  const cells: OccupancyCell[] =
    [];
  for (const slip of data.slips)
    for (const date of dates) {
      if (
        slip.status ===
        "maintenance"
      ) {
        cells.push({
          slipId:
            slip.id,
          date,
          state:
            "maintenance",
          label:
            "Maintenance",
        });
        continue;
      }
      const reservation =
        data.reservations.find(
          (item) =>
            item.slipId ===
              slip.id &&
            ![
              "cancelled",
              "completed",
            ].includes(
              item.status,
            ) &&
            item.startDate <=
              date &&
            date <
              item.endDate,
        );
      if (reservation) {
        cells.push({
          slipId:
            slip.id,
          date,
          state:
            reservation.status ===
            "checked-in"
              ? "occupied"
              : "reserved",
          sourceId:
            reservation.id,
          label:
            reservation.id,
        });
        continue;
      }
      const contract =
        contracts.find(
          (item) =>
            item.slipId ===
              slip.id &&
            item.state ===
              "active" &&
            item.startDate <=
              date &&
            date <
              item.endDate,
        );
      if (contract) {
        cells.push({
          slipId:
            slip.id,
          date,
          state:
            "contract",
          sourceId:
            contract.id,
          label:
            "Seasonal contract",
        });
        continue;
      }
      cells.push({
        slipId: slip.id,
        date,
        state: "open",
      });
    }
  return cells;
}

export function suggestConflictResolutions(
  candidate: Pick<
    Reservation,
    | "boatId"
    | "slipId"
    | "startDate"
    | "endDate"
  >,
  boats: Boat[],
  slips: Slip[],
  reservations: Reservation[],
): ConflictSuggestion[] {
  const boat =
    boats.find(
      (item) =>
        item.id ===
        candidate.boatId,
    );
  if (!boat) return [];
  const nights =
    daysBetween(
      candidate.startDate,
      candidate.endDate,
    );
  const suggestions: ConflictSuggestion[] =
    [];
  for (const slip of slips) {
    if (
      slip.id ===
        candidate.slipId ||
      slip.status ===
        "maintenance" ||
      !boatFitsSlip(
        boat,
        slip,
      )
    )
      continue;
    const conflict =
      reservations.some(
        (reservation) =>
          reservation.slipId ===
            slip.id &&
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
    if (!conflict) {
      const sizeWaste =
        Math.max(
          0,
          slip.lengthFt -
            boat.lengthFt,
        );
      suggestions.push({
        kind: "alternate-slip",
        score:
          100 -
          sizeWaste,
        title: `Move to Dock ${slip.dock} Slip ${slip.number}`,
        details: `Fits ${boat.lengthFt} ft vessel with ${sizeWaste} ft of extra length.`,
        slipId: slip.id,
        startDate:
          candidate.startDate,
        endDate:
          candidate.endDate,
      });
    }
  }
  for (
    let offset = 1;
    offset <= 7;
    offset += 1
  )
    for (const direction of [
      -1, 1,
    ]) {
      const start =
        new Date(
          `${candidate.startDate}T12:00:00Z`,
        );
      start.setUTCDate(
        start.getUTCDate() +
          offset *
            direction,
      );
      const end =
        new Date(start);
      end.setUTCDate(
        end.getUTCDate() +
          nights,
      );
      const startDate =
        start
          .toISOString()
          .slice(0, 10);
      const endDate = end
        .toISOString()
        .slice(0, 10);
      const conflict =
        reservations.some(
          (
            reservation,
          ) =>
            reservation.slipId ===
              candidate.slipId &&
            ![
              "cancelled",
              "completed",
            ].includes(
              reservation.status,
            ) &&
            rangesOverlap(
              startDate,
              endDate,
              reservation.startDate,
              reservation.endDate,
            ),
        );
      if (!conflict)
        suggestions.push(
          {
            kind: "date-shift",
            score:
              80 -
              offset * 5,
            title: `Shift ${offset} day${offset === 1 ? "" : "s"} ${direction < 0 ? "earlier" : "later"}`,
            details: `${startDate} through ${endDate}.`,
            slipId:
              candidate.slipId,
            startDate,
            endDate,
          },
        );
    }
  suggestions.push({
    kind: "waitlist",
    score: 20,
    title:
      "Move request to waitlist",
    details:
      "Preserve requested dates and offer the first compatible opening.",
  });
  return suggestions.sort(
    (a, b) =>
      b.score - a.score,
  );
}

export function aggregateAging(
  invoices: Invoice[],
  payments: Payment[],
  asOf: string,
): AgingSummary {
  const buckets: AgingSummary["buckets"] =
    {
      current: {
        count: 0,
        balance: 0,
      },
      "1-30": {
        count: 0,
        balance: 0,
      },
      "31-60": {
        count: 0,
        balance: 0,
      },
      "61-90": {
        count: 0,
        balance: 0,
      },
      "90+": {
        count: 0,
        balance: 0,
      },
    };
  for (const invoice of invoices) {
    const balance =
      invoiceBalance(
        invoice,
        payments,
      );
    if (
      balance <= 0 ||
      invoice.status ===
        "void"
    )
      continue;
    const pastDue =
      invoice.dueAt <
      asOf
        ? daysBetween(
            invoice.dueAt,
            asOf,
          )
        : 0;
    const key: keyof typeof buckets =
      pastDue === 0
        ? "current"
        : pastDue <= 30
          ? "1-30"
          : pastDue <= 60
            ? "31-60"
            : pastDue <=
                90
              ? "61-90"
              : "90+";
    buckets[key].count +=
      1;
    buckets[
      key
    ].balance += balance;
  }
  return {
    asOf,
    buckets,
    total: Object.values(
      buckets,
    ).reduce(
      (sum, bucket) =>
        sum +
        bucket.balance,
      0,
    ),
  };
}

export function calculateKpis(
  data: MarinaData,
  date: string,
): MarinaKpis {
  const serviceable =
    data.slips.filter(
      (slip) =>
        slip.status !==
        "maintenance",
    ).length;
  const active =
    data.reservations.filter(
      (reservation) =>
        ![
          "cancelled",
          "completed",
        ].includes(
          reservation.status,
        ) &&
        reservation.startDate <=
          date &&
        date <
          reservation.endDate,
    );
  return {
    occupancy:
      serviceable
        ? new Set(
            active.map(
              (
                reservation,
              ) =>
                reservation.slipId,
            ),
          ).size /
          serviceable
        : 0,
    arrivals:
      data.reservations.filter(
        (reservation) =>
          reservation.startDate ===
            date &&
          ![
            "cancelled",
            "completed",
          ].includes(
            reservation.status,
          ),
      ).length,
    departures:
      data.reservations.filter(
        (reservation) =>
          reservation.endDate ===
            date &&
          ![
            "cancelled",
          ].includes(
            reservation.status,
          ),
      ).length,
    openWorkOrders:
      data.workOrders.filter(
        (order) =>
          order.status !==
          "complete",
      ).length,
    overdueInvoices:
      data.invoices.filter(
        (invoice) =>
          invoice.status ===
            "overdue" &&
          invoiceBalance(
            invoice,
            data.payments,
          ) > 0,
      ).length,
    receivables:
      data.invoices.reduce(
        (sum, invoice) =>
          sum +
          invoiceBalance(
            invoice,
            data.payments,
          ),
        0,
      ),
    fuelGallons:
      data.fuelSales
        .filter(
          (sale) =>
            sale.soldAt.slice(
              0,
              10,
            ) === date,
        )
        .reduce(
          (sum, sale) =>
            sum +
            sale.gallons,
          0,
        ),
    fuelRevenue:
      data.fuelSales
        .filter(
          (sale) =>
            sale.soldAt.slice(
              0,
              10,
            ) === date,
        )
        .reduce(
          (sum, sale) =>
            sum +
            sale.gallons *
              sale.pricePerGallon,
          0,
        ),
    waitlistDemand:
      data.waitlist.filter(
        (entry) =>
          entry.status ===
            "waiting" ||
          entry.status ===
            "offered",
      ).length,
  };
}

export function mapImportRows<
  T extends object,
>(
  rows: Record<
    string,
    string
  >[],
  plan: ImportPlan,
  schema: ImportSchema<T>,
  existingIdentities: Set<string>,
): ImportResult<T> {
  const accepted: T[] =
    [];
  const rejected: ImportResult<T>["rejected"] =
    [];
  const warnings: ImportResult<T>["warnings"] =
    [];
  rows.forEach(
    (
      source,
      rowIndex,
    ) => {
      const candidate: Partial<T> =
        {};
      const issues: ValidationIssue[] =
        [];
      for (const mapping of plan.columns) {
        const definition =
          schema.columns[
            mapping.target as keyof T
          ];
        let raw =
          source[
            mapping
              .source
          ] ?? "";
        if (
          mapping.transform ===
          "trim"
        )
          raw =
            raw.trim();
        if (
          mapping.transform ===
          "upper"
        )
          raw =
            raw.toUpperCase();
        if (
          mapping.transform ===
          "lower"
        )
          raw =
            raw.toLowerCase();
        if (
          (!raw ||
            !definition) &&
          mapping.required
        ) {
          issues.push({
            field:
              mapping.source,
            message: `${mapping.source} is required.`,
          });
          continue;
        }
        if (
          !definition ||
          !raw
        )
          continue;
        try {
          const value =
            definition.parse(
              raw,
            );
          candidate[
            mapping.target as keyof T
          ] = value;
          const message =
            definition.validate?.(
              value,
              candidate,
            );
          if (message)
            issues.push({
              field:
                mapping.source,
              message,
            });
        } catch (reason) {
          issues.push({
            field:
              mapping.source,
            message:
              reason instanceof
              Error
                ? reason.message
                : `Could not parse ${mapping.source}.`,
          });
        }
      }
      const identity =
        schema.identity(
          candidate,
        );
      if (
        existingIdentities.has(
          identity,
        )
      ) {
        if (
          plan.duplicateStrategy ===
          "reject"
        )
          issues.push({
            field:
              "identity",
            message: `Duplicate ${identity}.`,
          });
        if (
          plan.duplicateStrategy ===
          "skip"
        ) {
          warnings.push({
            row:
              rowIndex +
              2,
            message: `Skipped duplicate ${identity}.`,
          });
          return;
        }
        if (
          plan.duplicateStrategy ===
          "update"
        )
          warnings.push({
            row:
              rowIndex +
              2,
            message: `Existing ${identity} will be updated.`,
          });
      }
      if (issues.length)
        rejected.push({
          row:
            rowIndex + 2,
          source,
          issues,
        });
      else
        accepted.push(
          candidate as T,
        );
    },
  );
  return {
    accepted,
    rejected,
    warnings,
  };
}

export function scheduleNotifications(
  notifications: Notification[],
  now: string,
  send: (
    notification: Notification,
  ) => {
    success: boolean;
    error?: string;
  },
): Notification[] {
  return notifications.map(
    (notification) => {
      if (
        notification.status !==
          "scheduled" ||
        notification.scheduledAt >
          now
      )
        return notification;
      const result =
        send(
          notification,
        );
      return result.success
        ? {
            ...notification,
            status:
              "sent",
            sentAt: now,
          }
        : {
            ...notification,
            status:
              "failed",
            error:
              result.error ??
              "Unknown delivery error.",
          };
    },
  );
}

export function executeReport<
  T extends Record<
    string,
    unknown
  >,
>(
  rows: T[],
  definition: ReportDefinition,
): {
  rows: Record<
    string,
    unknown
  >[];
  checksum: string;
} {
  const selected = rows
    .filter((row) =>
      definition.filters.every(
        (filter) =>
          applyReportFilter(
            row,
            filter,
          ),
      ),
    )
    .sort((a, b) => {
      for (const rule of definition.sort) {
        const result =
          String(
            a[
              rule.key
            ] ?? "",
          ).localeCompare(
            String(
              b[
                rule.key
              ] ?? "",
            ),
            undefined,
            {
              numeric: true,
            },
          );
        if (result)
          return rule.direction ===
            "asc"
            ? result
            : -result;
      }
      return 0;
    })
    .map((row) =>
      Object.fromEntries(
        definition.columns.map(
          (column) => [
            column.key,
            row[
              column.key
            ] ?? null,
          ],
        ),
      ),
    );
  return {
    rows: selected,
    checksum:
      stableChecksum(
        selected,
      ),
  };
}

export function createUndoCommand<
  T,
>(
  label: string,
  actorId: Id,
  before: T,
  after: T,
  apply: (
    value: T,
  ) => void,
  now: string,
  ttlSeconds = 30,
): UndoCommand<T> {
  const expires =
    new Date(now);
  expires.setUTCSeconds(
    expires.getUTCSeconds() +
      ttlSeconds,
  );
  return {
    id: `undo_${stableChecksum({ label, actorId, now })}`,
    label,
    appliedAt: now,
    actorId,
    before:
      structuredClone(
        before,
      ),
    after:
      structuredClone(
        after,
      ),
    apply,
    expiresAt:
      expires.toISOString(),
  };
}

export function runUndo<
  T,
>(
  command: UndoCommand<T>,
  now: string,
): T {
  if (
    command.expiresAt <
    now
  )
    throw new Error(
      "Undo window has expired.",
    );
  const value =
    structuredClone(
      command.before,
    );
  command.apply(value);
  return value;
}

export function validateInvoiceForPosting(
  invoice: Invoice,
): ValidationIssue[] {
  const issues: ValidationIssue[] =
    [];
  if (
    !invoice.customerId
  )
    issues.push({
      field:
        "customerId",
      message:
        "Invoice customer is required.",
    });
  if (
    !invoice.lines.length
  )
    issues.push({
      field: "lines",
      message:
        "Invoice needs at least one line.",
    });
  invoice.lines.forEach(
    (line, index) => {
      if (
        !line.description.trim()
      )
        issues.push({
          field: `lines.${index}.description`,
          message:
            "Line description is required.",
        });
      if (
        line.quantity <=
        0
      )
        issues.push({
          field: `lines.${index}.quantity`,
          message:
            "Line quantity must be positive.",
        });
      if (
        !Number.isFinite(
          line.unitPrice,
        )
      )
        issues.push({
          field: `lines.${index}.unitPrice`,
          message:
            "Line price must be finite.",
        });
    },
  );
  if (
    invoice.dueAt <
    invoice.issuedAt
  )
    issues.push({
      field: "dueAt",
      message:
        "Due date cannot precede issue date.",
    });
  if (
    invoiceTotal(
      invoice,
    ) < 0
  )
    issues.push({
      field: "lines",
      message:
        "Invoice total cannot be negative.",
    });
  return issues;
}
