import {
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  createUndoCommand,
  evaluateTransition,
  executeReport,
  mapImportRows,
  MemoryRepository,
  occupancyMatrix,
  runUndo,
  scheduleNotifications,
  suggestConflictResolutions,
  validateInvoiceForPosting,
  aggregateAging,
  calculateKpis,
  type ImportSchema,
  type RepositoryRecord,
} from "./workflow";
import { seedData } from "./seed";
import type {
  ImportPlan,
  Notification,
  ReportDefinition,
} from "./advanced";
import type { Invoice } from "./domain";

interface DemoRecord extends RepositoryRecord {
  name: string;
  status:
    "open" | "closed";
  amount: number;
}
const initial: DemoRecord[] =
  [
    {
      id: "record_1",
      name: "Alpha",
      status: "open",
      amount: 10,
      createdAt:
        "2027-01-01T00:00:00Z",
      updatedAt:
        "2027-01-01T00:00:00Z",
      version: 1,
    },
    {
      id: "record_2",
      name: "Bravo",
      status: "closed",
      amount: 20,
      createdAt:
        "2027-01-02T00:00:00Z",
      updatedAt:
        "2027-01-02T00:00:00Z",
      version: 1,
    },
    {
      id: "record_3",
      name: "Charlie",
      status: "open",
      amount: 30,
      createdAt:
        "2027-01-03T00:00:00Z",
      updatedAt:
        "2027-01-03T00:00:00Z",
      version: 1,
    },
  ];

describe("workflow transition policy", () => {
  it("allows a guarded reservation confirmation", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "reservation",
          entityId:
            "res_1",
          from: "inquiry",
          to: "confirmed",
          role: "harbor-master",
          context: {},
        },
        {
          "valid-dates": true,
          "slip-fit": true,
          "no-conflict": true,
        },
      );
    expect(
      result.allowed,
    ).toBe(true);
    expect(
      result.sideEffects,
    ).toEqual([
      "audit",
      "confirmation-notification",
    ]);
  });
  it("reports each unsatisfied guard", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "reservation",
          entityId:
            "res_1",
          from: "inquiry",
          to: "confirmed",
          role: "harbor-master",
          context: {},
        },
        {
          "valid-dates": false,
          "slip-fit": false,
          "no-conflict": true,
        },
      );
    expect(
      result.allowed,
    ).toBe(false);
    expect(
      result.issues.map(
        (item) =>
          item.field,
      ),
    ).toEqual([
      "valid-dates",
      "slip-fit",
    ]);
  });
  it("rejects undefined transitions", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "reservation",
          entityId:
            "res_1",
          from: "inquiry",
          to: "completed",
          role: "administrator",
          context: {},
        },
        {},
      );
    expect(
      result.allowed,
    ).toBe(false);
    expect(
      result.issues[0]
        .message,
    ).toContain(
      "not defined",
    );
  });
  it("enforces role policy", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "work-order",
          entityId:
            "wo_1",
          from: "new",
          to: "scheduled",
          role: "viewer",
          context: {},
        },
        {
          "technician-assigned": true,
        },
      );
    expect(
      result.issues.map(
        (item) =>
          item.field,
      ),
    ).toContain("role");
  });
  it("requires reasons on cancellation", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "reservation",
          entityId:
            "res_1",
          from: "confirmed",
          to: "cancelled",
          role: "harbor-master",
          context: {},
        },
        {},
      );
    expect(
      result.issues.map(
        (item) =>
          item.field,
      ),
    ).toContain(
      "reason",
    );
  });
  it("allows reasoned cancellation", () => {
    const result =
      evaluateTransition(
        {
          entity:
            "reservation",
          entityId:
            "res_1",
          from: "confirmed",
          to: "cancelled",
          role: "harbor-master",
          reason:
            "Guest requested cancellation.",
          context: {},
        },
        {},
      );
    expect(
      result.allowed,
    ).toBe(true);
    expect(
      result.sideEffects,
    ).toContain(
      "release-slip",
    );
  });
});

describe("versioned memory repository", () => {
  it("pages and reports total counts", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    const page =
      repository.list({
        page: 1,
        pageSize: 2,
        sort: {
          key: "name",
          direction:
            "asc",
        },
      });
    expect(
      page.items.map(
        (item) =>
          item.name,
      ),
    ).toEqual([
      "Alpha",
      "Bravo",
    ]);
    expect(
      page.total,
    ).toBe(3);
    expect(
      page.pages,
    ).toBe(2);
  });
  it("bounds invalid page requests", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    expect(
      repository.list({
        page: 999,
        pageSize: 0,
      }).page,
    ).toBe(3);
    expect(
      repository.list({
        page: 999,
        pageSize: 0,
      }).pageSize,
    ).toBe(1);
  });
  it("filters and searches records", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    expect(
      repository
        .list({
          page: 1,
          pageSize: 10,
          search: "char",
          filters: [
            {
              key: "status",
              value:
                "open",
            },
          ],
        })
        .items.map(
          (item) =>
            item.id,
        ),
    ).toEqual([
      "record_3",
    ]);
  });
  it("returns defensive copies", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    const record =
      repository.get(
        "record_1",
      )!;
    record.name =
      "Mutated";
    expect(
      repository.get(
        "record_1",
      )?.name,
    ).toBe("Alpha");
  });
  it("creates records and audit history", () => {
    const repository =
      new MemoryRepository<DemoRecord>();
    repository.create(
      initial[0],
      "actor_1",
    );
    expect(
      repository.get(
        "record_1",
      ),
    ).toEqual(
      initial[0],
    );
    expect(
      repository.history(
        "record_1",
      )[0].action,
    ).toBe("create");
  });
  it("rejects duplicate IDs", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    expect(() =>
      repository.create(
        initial[0],
        "actor_1",
      ),
    ).toThrow(
      "already exists",
    );
  });
  it("updates with optimistic concurrency", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    const updated =
      repository.update(
        "record_1",
        1,
        {
          name: "Alpha updated",
        },
        "actor_1",
        "2027-01-02T00:00:00Z",
      );
    expect(
      updated.version,
    ).toBe(2);
    expect(
      updated.name,
    ).toBe(
      "Alpha updated",
    );
    expect(
      repository.history(
        "record_1",
      )[0].changedFields,
    ).toEqual(
      expect.arrayContaining(
        [
          "name",
          "updatedAt",
          "version",
        ],
      ),
    );
  });
  it("rejects stale updates", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    repository.update(
      "record_1",
      1,
      { amount: 11 },
      "actor_1",
      "2027-01-02",
    );
    expect(() =>
      repository.update(
        "record_1",
        1,
        { amount: 12 },
        "actor_2",
        "2027-01-03",
      ),
    ).toThrow(
      "Refresh before saving",
    );
  });
  it("deletes only an expected version", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    expect(() =>
      repository.delete(
        "record_1",
        2,
        "actor_1",
        "2027-01-02",
      ),
    ).toThrow(
      "changed before deletion",
    );
    repository.delete(
      "record_1",
      1,
      "actor_1",
      "2027-01-02",
    );
    expect(
      repository.get(
        "record_1",
      ),
    ).toBeUndefined();
  });
  it("restores a prior update snapshot", () => {
    const repository =
      new MemoryRepository(
        initial,
      );
    repository.update(
      "record_1",
      1,
      { name: "Second" },
      "actor_1",
      "2027-01-02",
    );
    const revision =
      repository.history(
        "record_1",
      )[0];
    const restored =
      repository.restore(
        "record_1",
        revision.id,
        2,
        "actor_2",
        "2027-01-03",
      );
    expect(
      restored.name,
    ).toBe("Alpha");
    expect(
      restored.version,
    ).toBe(3);
    expect(
      repository.history(
        "record_1",
      )[0].action,
    ).toBe("restore");
  });
});

describe("occupancy planning", () => {
  it("creates one cell per slip and date", () => {
    const dates = [
      "2026-11-29",
      "2026-11-30",
    ];
    expect(
      occupancyMatrix(
        seedData,
        dates,
      ),
    ).toHaveLength(
      seedData.slips
        .length *
        dates.length,
    );
  });
  it("marks maintenance before reservation lookup", () => {
    const cell =
      occupancyMatrix(
        seedData,
        ["2026-11-29"],
      ).find(
        (item) =>
          item.slipId ===
          "slip_b02",
      );
    expect(
      cell?.state,
    ).toBe(
      "maintenance",
    );
  });
  it("distinguishes checked-in and confirmed stays", () => {
    const cells =
      occupancyMatrix(
        seedData,
        [
          "2026-11-29",
          "2026-11-30",
        ],
      );
    expect(
      cells.find(
        (item) =>
          item.slipId ===
            "slip_a02" &&
          item.date ===
            "2026-11-29",
      )?.state,
    ).toBe("occupied");
    expect(
      cells.find(
        (item) =>
          item.slipId ===
            "slip_a03" &&
          item.date ===
            "2026-11-30",
      )?.state,
    ).toBe("reserved");
  });
  it("marks active seasonal contracts on otherwise open cells", () => {
    const contracts = [
      {
        id: "contract_1",
        slipId:
          "slip_c03",
        startDate:
          "2026-01-01",
        endDate:
          "2027-01-01",
        state: "active",
      },
    ];
    expect(
      occupancyMatrix(
        seedData,
        ["2026-11-29"],
        contracts,
      ).find(
        (item) =>
          item.slipId ===
          "slip_c03",
      )?.state,
    ).toBe("contract");
  });
});

describe("reservation conflict suggestions", () => {
  const candidate = {
    boatId: "boat_aster",
    slipId: "slip_a02",
    startDate:
      "2026-11-29",
    endDate:
      "2026-12-01",
  };
  it("finds physically compatible open alternatives", () => {
    const suggestions =
      suggestConflictResolutions(
        candidate,
        seedData.boats,
        seedData.slips,
        seedData.reservations,
      );
    expect(
      suggestions.some(
        (item) =>
          item.kind ===
            "alternate-slip" &&
          item.slipId ===
            "slip_b01",
      ),
    ).toBe(true);
    expect(
      suggestions.some(
        (item) =>
          item.slipId ===
          "slip_a01",
      ),
    ).toBe(false);
  });
  it("finds nearby date shifts", () => {
    const suggestions =
      suggestConflictResolutions(
        candidate,
        seedData.boats,
        seedData.slips,
        seedData.reservations,
      );
    expect(
      suggestions.some(
        (item) =>
          item.kind ===
          "date-shift",
      ),
    ).toBe(true);
  });
  it("always offers a waitlist fallback for a valid boat", () =>
    expect(
      suggestConflictResolutions(
        candidate,
        seedData.boats,
        seedData.slips,
        seedData.reservations,
      ).at(-1)?.kind,
    ).toBe("waitlist"));
  it("returns no suggestions for an unknown boat", () =>
    expect(
      suggestConflictResolutions(
        {
          ...candidate,
          boatId:
            "missing",
        },
        seedData.boats,
        seedData.slips,
        seedData.reservations,
      ),
    ).toEqual([]));
});

describe("financial aging and operational KPIs", () => {
  it("aggregates balances into aging buckets", () => {
    const summary =
      aggregateAging(
        seedData.invoices,
        seedData.payments,
        "2026-11-29",
      );
    expect(
      summary.total,
    ).toBeGreaterThan(0);
    expect(
      summary.buckets[
        "1-30"
      ].count,
    ).toBe(1);
    expect(
      summary.buckets
        .current.count,
    ).toBe(1);
  });
  it("excludes void and settled invoices", () => {
    const invoices: Invoice[] =
      seedData.invoices.map(
        (
          invoice,
          index,
        ) =>
          index === 0
            ? {
                ...invoice,
                status:
                  "void",
              }
            : invoice,
      );
    const summary =
      aggregateAging(
        invoices,
        seedData.payments,
        "2026-11-29",
      );
    expect(
      summary.total,
    ).toBeLessThan(
      aggregateAging(
        seedData.invoices,
        seedData.payments,
        "2026-11-29",
      ).total,
    );
  });
  it("calculates dashboard KPIs from source records", () => {
    const metrics =
      calculateKpis(
        seedData,
        "2026-11-29",
      );
    expect(
      metrics.occupancy,
    ).toBeCloseTo(1 / 7);
    expect(
      metrics.openWorkOrders,
    ).toBe(3);
    expect(
      metrics.overdueInvoices,
    ).toBe(1);
    expect(
      metrics.waitlistDemand,
    ).toBe(1);
  });
  it("handles a marina with no serviceable slips", () => {
    const data = {
      ...seedData,
      slips:
        seedData.slips.map(
          (slip) => ({
            ...slip,
            status:
              "maintenance" as const,
          }),
        ),
    };
    expect(
      calculateKpis(
        data,
        "2026-11-29",
      ).occupancy,
    ).toBe(0);
  });
});

describe("typed import validation", () => {
  interface ImportedPart {
    sku: string;
    name: string;
    quantity: number;
    active: boolean;
  }
  const plan: ImportPlan =
    {
      entity:
        "inventory",
      columns: [
        {
          source: "SKU",
          target: "sku",
          required: true,
          transform:
            "upper",
        },
        {
          source: "Name",
          target: "name",
          required: true,
          transform:
            "trim",
        },
        {
          source:
            "Quantity",
          target:
            "quantity",
          required: true,
          transform:
            "number",
        },
        {
          source:
            "Active",
          target:
            "active",
          required: false,
          transform:
            "boolean",
        },
      ],
      duplicateStrategy:
        "reject",
      dryRun: true,
    };
  const schema: ImportSchema<ImportedPart> =
    {
      entity:
        "inventory",
      columns: {
        sku: {
          required: true,
          parse: (
            value,
          ) => value,
          validate: (
            value,
          ) =>
            value.length <
            3
              ? "SKU is too short."
              : undefined,
        },
        name: {
          required: true,
          parse: (
            value,
          ) => value,
        },
        quantity: {
          required: true,
          parse: (
            value,
          ) => {
            const parsed =
              Number(
                value,
              );
            if (
              !Number.isFinite(
                parsed,
              )
            )
              throw new Error(
                "Quantity is not a number.",
              );
            return parsed;
          },
          validate: (
            value,
          ) =>
            value < 0
              ? "Quantity cannot be negative."
              : undefined,
        },
        active: {
          parse: (
            value,
          ) =>
            [
              "true",
              "1",
              "yes",
            ].includes(
              value.toLowerCase(),
            ),
        },
      },
      identity: (row) =>
        row.sku ?? "",
    };
  it("maps valid rows with transforms", () => {
    const result =
      mapImportRows(
        [
          {
            SKU: " ab-10 ",
            Name: "  Bilge Pump  ",
            Quantity:
              "4",
            Active:
              "yes",
          },
        ],
        plan,
        schema,
        new Set(),
      );
    expect(
      result.accepted,
    ).toEqual([
      {
        sku: " AB-10 ",
        name: "Bilge Pump",
        quantity: 4,
        active: true,
      },
    ]);
    expect(
      result.rejected,
    ).toEqual([]);
  });
  it("reports parse and validation failures with spreadsheet rows", () => {
    const result =
      mapImportRows(
        [
          {
            SKU: "A",
            Name: "",
            Quantity:
              "nope",
            Active:
              "yes",
          },
        ],
        plan,
        schema,
        new Set(),
      );
    expect(
      result.accepted,
    ).toHaveLength(0);
    expect(
      result.rejected[0]
        .row,
    ).toBe(2);
    expect(
      result.rejected[0].issues.map(
        (item) =>
          item.field,
      ),
    ).toEqual(
      expect.arrayContaining(
        [
          "SKU",
          "Name",
          "Quantity",
        ],
      ),
    );
  });
  it("rejects known identities", () => {
    const result =
      mapImportRows(
        [
          {
            SKU: "KNOWN",
            Name: "Part",
            Quantity:
              "1",
            Active:
              "true",
          },
        ],
        plan,
        schema,
        new Set([
          "KNOWN",
        ]),
      );
    expect(
      result.rejected[0]
        .issues[0]
        .message,
    ).toContain(
      "Duplicate",
    );
  });
  it("skips duplicates with a warning", () => {
    const result =
      mapImportRows(
        [
          {
            SKU: "KNOWN",
            Name: "Part",
            Quantity:
              "1",
            Active:
              "true",
          },
        ],
        {
          ...plan,
          duplicateStrategy:
            "skip",
        },
        schema,
        new Set([
          "KNOWN",
        ]),
      );
    expect(
      result.accepted,
    ).toHaveLength(0);
    expect(
      result.warnings[0]
        .message,
    ).toContain(
      "Skipped",
    );
  });
  it("allows update duplicates with a warning", () => {
    const result =
      mapImportRows(
        [
          {
            SKU: "KNOWN",
            Name: "Part",
            Quantity:
              "1",
            Active:
              "true",
          },
        ],
        {
          ...plan,
          duplicateStrategy:
            "update",
        },
        schema,
        new Set([
          "KNOWN",
        ]),
      );
    expect(
      result.accepted,
    ).toHaveLength(1);
    expect(
      result.warnings[0]
        .message,
    ).toContain(
      "updated",
    );
  });
});

describe("notification scheduler", () => {
  const notifications: Notification[] =
    [
      {
        id: "notification_1",
        channel:
          "email-preview",
        recipientType:
          "customer",
        recipientId:
          "customer_1",
        template:
          "arrival",
        subject:
          "Arrival",
        body: "Welcome",
        scheduledAt:
          "2027-01-01T10:00:00Z",
        status:
          "scheduled",
      },
      {
        id: "notification_2",
        channel:
          "in-app",
        recipientType:
          "staff",
        recipientId:
          "staff_1",
        template: "task",
        subject: "Task",
        body: "Later",
        scheduledAt:
          "2028-01-01T10:00:00Z",
        status:
          "scheduled",
      },
    ];
  it("sends due notifications and preserves future items", () => {
    const send = vi.fn(
      () => ({
        success: true,
      }),
    );
    const result =
      scheduleNotifications(
        notifications,
        "2027-06-01T00:00:00Z",
        send,
      );
    expect(
      result.map(
        (item) =>
          item.status,
      ),
    ).toEqual([
      "sent",
      "scheduled",
    ]);
    expect(
      send,
    ).toHaveBeenCalledTimes(
      1,
    );
  });
  it("records delivery failure without throwing", () => {
    const result =
      scheduleNotifications(
        notifications,
        "2027-06-01T00:00:00Z",
        () => ({
          success: false,
          error:
            "Preview service unavailable.",
        }),
      );
    expect(
      result[0].status,
    ).toBe("failed");
    expect(
      result[0].error,
    ).toBe(
      "Preview service unavailable.",
    );
  });
});

describe("report execution", () => {
  const definition: ReportDefinition =
    {
      id: "report_1",
      name: "Open amounts",
      category:
        "finance",
      columns: [
        {
          key: "name",
          label: "Name",
          format: "text",
        },
        {
          key: "amount",
          label:
            "Amount",
          format:
            "money",
        },
      ],
      filters: [
        {
          key: "status",
          operator: "eq",
          value: "open",
        },
      ],
      sort: [
        {
          key: "amount",
          direction:
            "desc",
        },
      ],
      accessRoles: [
        "accounting",
      ],
    };
  it("projects only selected columns after filter and sort", () => {
    const result =
      executeReport(
        initial as unknown as Record<
          string,
          unknown
        >[],
        definition,
      );
    expect(
      result.rows,
    ).toEqual([
      {
        name: "Charlie",
        amount: 30,
      },
      {
        name: "Alpha",
        amount: 10,
      },
    ]);
    expect(
      result.checksum,
    ).toMatch(
      /^[a-f0-9]{8}$/,
    );
  });
  it("returns a stable checksum", () =>
    expect(
      executeReport(
        initial as unknown as Record<
          string,
          unknown
        >[],
        definition,
      ).checksum,
    ).toBe(
      executeReport(
        initial as unknown as Record<
          string,
          unknown
        >[],
        definition,
      ).checksum,
    ));
});

describe("undo commands", () => {
  it("restores state inside the undo window", () => {
    let value = {
      count: 2,
    };
    const command =
      createUndoCommand(
        "Increment",
        "actor_1",
        { count: 1 },
        value,
        (next) => {
          value = next;
        },
        "2027-01-01T00:00:00Z",
        30,
      );
    expect(
      runUndo(
        command,
        "2027-01-01T00:00:20Z",
      ),
    ).toEqual({
      count: 1,
    });
    expect(
      value,
    ).toEqual({
      count: 1,
    });
  });
  it("rejects expired undo commands", () => {
    const command =
      createUndoCommand(
        "Increment",
        "actor_1",
        { count: 1 },
        { count: 2 },
        () => undefined,
        "2027-01-01T00:00:00Z",
        30,
      );
    expect(() =>
      runUndo(
        command,
        "2027-01-01T00:00:31Z",
      ),
    ).toThrow("expired");
  });
});

describe("invoice posting validation", () => {
  it("accepts a complete invoice", () =>
    expect(
      validateInvoiceForPosting(
        seedData
          .invoices[0],
      ),
    ).toEqual([]));
  it("rejects missing customer, lines, and reversed dates", () => {
    const invoice: Invoice =
      {
        ...seedData
          .invoices[0],
        customerId: "",
        lines: [],
        issuedAt:
          "2027-01-02",
        dueAt:
          "2027-01-01",
      };
    expect(
      validateInvoiceForPosting(
        invoice,
      ).map(
        (item) =>
          item.field,
      ),
    ).toEqual([
      "customerId",
      "lines",
      "dueAt",
    ]);
  });
  it("reports malformed line details", () => {
    const invoice: Invoice =
      {
        ...seedData
          .invoices[0],
        lines: [
          {
            id: "line_1",
            description:
              "",
            quantity: 0,
            unitPrice:
              Number.NaN,
            taxable: true,
          },
        ],
      };
    expect(
      validateInvoiceForPosting(
        invoice,
      ).map(
        (item) =>
          item.field,
      ),
    ).toEqual([
      "lines.0.description",
      "lines.0.quantity",
      "lines.0.unitPrice",
    ]);
  });
});
