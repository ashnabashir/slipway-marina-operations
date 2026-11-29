import {
  describe,
  expect,
  it,
} from "vitest";
import {
  agingBucket,
  applyCredit,
  applyInventoryMovement,
  applyReportFilter,
  availableQuantity,
  berthWindowsForRange,
  can,
  changedFields,
  credentialIssues,
  derivePurchaseOrderStatus,
  documentStatus,
  dueNotifications,
  estimateSubtotal,
  estimateTax,
  estimateTotal,
  expireOffers,
  failedInspectionItems,
  fuelDeliveryIssues,
  fuelVariance,
  incidentIssues,
  inspectionCompletion,
  laborCharge,
  laborDurationHours,
  meterConsumption,
  overlapMinutes,
  parseCsv,
  posBalance,
  posSubtotal,
  posTax,
  posTendered,
  posTotal,
  purchaseOrderTotal,
  quoteRate,
  renderNotification,
  reorderSuggestions,
  restoreRevision,
  retailFuelPrice,
  runReport,
  scoreWaitlist,
  shiftConflicts,
  shiftPaidHours,
  stableChecksum,
  technicianConflict,
  toCsv,
  validateBackup,
  validateRefund,
  validateSeasonalContract,
  yardMovementIssues,
  type AccessCredential,
  type AuditRevision,
  type BackupEnvelope,
  type CreditMemo,
  type FuelDelivery,
  type FuelTank,
  type Incident,
  type InventoryMovement,
  type InventoryPart,
  type LaborEntry,
  type MeterReading,
  type Notification,
  type PosTransaction,
  type PurchaseOrder,
  type RateRule,
  type Refund,
  type RepairEstimate,
  type ReportDefinition,
  type SafetyInspection,
  type SeasonalContract,
  type StaffShift,
  type TechnicianAssignment,
  type UtilityMeter,
  type WaitlistOffer,
  type YardEquipment,
  type YardMovement,
} from "./advanced";

const contract: SeasonalContract =
  {
    id: "contract_1",
    customerId:
      "customer_1",
    boatId: "boat_1",
    slipId: "slip_1",
    season: "summer",
    startDate:
      "2027-05-01",
    endDate:
      "2027-10-01",
    billingCycle:
      "monthly",
    baseRate: 4200,
    utilityPlan:
      "metered",
    deposit: 800,
    state: "active",
    signedAt:
      "2027-01-02T10:00:00Z",
    renewalNoticeDate:
      "2027-08-15",
  };
const equipment: YardEquipment =
  {
    id: "lift_1",
    name: "Travel Lift",
    kind: "travel-lift",
    maxWeightLb: 60000,
    maxBeamFt: 18,
    unavailableWindows: [
      {
        start:
          "2027-06-01T12:00:00Z",
        end: "2027-06-01T13:00:00Z",
        reason:
          "inspection",
      },
    ],
    inspectionDue:
      "2027-07-01",
  };
const movement: YardMovement =
  {
    id: "move_1",
    boatId: "boat_1",
    kind: "haul",
    scheduledStart:
      "2027-06-01T10:00:00Z",
    scheduledEnd:
      "2027-06-01T11:00:00Z",
    equipmentId:
      "lift_1",
    operatorId:
      "staff_1",
    origin:
      "launch well",
    destination:
      "yard A12",
    status: "scheduled",
    checklistComplete: false,
    notes: "",
  };
const meter: UtilityMeter =
  {
    id: "meter_1",
    slipId: "slip_1",
    utility: "electric",
    serial: "DEMO-100",
    unit: "kWh",
    multiplier: 10,
    active: true,
    installedAt:
      "2026-01-01",
  };
const priorReading: MeterReading =
  {
    id: "read_1",
    meterId: "meter_1",
    slipId: "slip_1",
    utility: "electric",
    readAt:
      "2027-06-01T10:00:00Z",
    reading: 100,
    source: "manual",
    note: "",
  };
const currentReading: MeterReading =
  {
    ...priorReading,
    id: "read_2",
    readAt:
      "2027-06-02T10:00:00Z",
    reading: 112.5,
  };
const part: InventoryPart =
  {
    id: "part_1",
    sku: "P-100",
    name: "Pump gasket",
    category: "plumbing",
    unit: "each",
    quantityOnHand: 8,
    quantityCommitted: 3,
    reorderPoint: 5,
    reorderQuantity: 10,
    unitCost: 4,
    retailPrice: 9,
    taxable: true,
    location: "bin A",
    vendorId: "vendor_1",
  };
const estimate: RepairEstimate =
  {
    id: "estimate_1",
    workOrderId: "wo_1",
    revision: 1,
    lines: [
      {
        id: "line_1",
        kind: "labor",
        description:
          "Inspection",
        quantity: 2,
        unitPrice: 125,
        taxable: false,
      },
      {
        id: "line_2",
        kind: "part",
        description:
          "Gasket",
        quantity: 2,
        unitPrice: 10,
        taxable: true,
      },
    ],
    taxRate: 0.1,
    approval: "pending",
    expiresAt:
      "2027-07-01",
    customerNote: "",
    internalNote: "",
  };
const po: PurchaseOrder =
  {
    id: "po_1",
    number: "PO-DEMO-1",
    vendorId: "vendor_1",
    orderedAt:
      "2027-06-01",
    status: "submitted",
    lines: [
      {
        id: "line_1",
        partId: "part_1",
        description:
          "Pump gasket",
        quantity: 10,
        unitCost: 4,
        receivedQuantity: 0,
        taxRate: 0.1,
      },
    ],
    shipping: 5,
    note: "",
  };
const tank: FuelTank = {
  id: "tank_1",
  fuelType: "diesel",
  name: "Diesel 1",
  capacityGallons: 10000,
  measuredGallons: 4800,
  bookGallons: 5000,
  lowLevelGallons: 1200,
  lastMeasuredAt:
    "2027-06-01T08:00:00Z",
  varianceTolerancePercent: 2,
};
const delivery: FuelDelivery =
  {
    id: "delivery_1",
    tankId: "tank_1",
    vendorId: "vendor_1",
    deliveredAt:
      "2027-06-01T09:00:00Z",
    billOfLading:
      "DEMO-BOL-1",
    grossGallons: 1000,
    netGallons: 990,
    unitCost: 3.2,
    taxPerGallon: 0.4,
    startingGauge: 4800,
    endingGauge: 5790,
    acceptedBy:
      "staff_1",
    note: "",
  };
const transaction: PosTransaction =
  {
    id: "pos_1",
    number: "POS-DEMO-1",
    customerId:
      "customer_1",
    boatId: "boat_1",
    openedAt:
      "2027-06-01T10:00:00Z",
    cashierId: "staff_1",
    lines: [
      {
        id: "line_1",
        kind: "part",
        description:
          "Line",
        quantity: 2,
        unitPrice: 10,
        taxRate: 0.1,
      },
    ],
    tenders: [
      {
        method: "cash",
        amount: 10,
        reference:
          "demo",
      },
    ],
    status: "open",
  };
const inspection: SafetyInspection =
  {
    id: "inspection_1",
    template:
      "Fuel dock",
    location:
      "Fuel dock",
    inspectedAt:
      "2027-06-01T08:00:00Z",
    inspectorId:
      "staff_1",
    items: [
      {
        label:
          "Extinguisher",
        result: "pass",
        note: "",
      },
      {
        label:
          "Spill kit",
        result: "fail",
        note: "Restock pads",
      },
      {
        label:
          "Optional sign",
        result: "na",
        note: "",
      },
    ],
    correctiveActions: [
      "Restock spill kit",
    ],
    dueAt: "2027-06-02",
  };

describe("authorization policies", () => {
  it("grants administrators every documented permission", () => {
    expect(
      can(
        "administrator",
        "settings.write",
      ),
    ).toBe(true);
    expect(
      can(
        "administrator",
        "fuel.write",
      ),
    ).toBe(true);
  });
  it("prevents viewers from mutating operational state", () => {
    expect(
      can(
        "viewer",
        "reservation.read",
      ),
    ).toBe(true);
    expect(
      can(
        "viewer",
        "reservation.write",
      ),
    ).toBe(false);
    expect(
      can(
        "viewer",
        "settings.write",
      ),
    ).toBe(false);
  });
  it("limits fuel clerks to their operational lane", () => {
    expect(
      can(
        "fuel-clerk",
        "fuel.write",
      ),
    ).toBe(true);
    expect(
      can(
        "fuel-clerk",
        "service.write",
      ),
    ).toBe(false);
  });
});

describe("seasonal and yard operations", () => {
  it("accepts a coherent seasonal contract", () =>
    expect(
      validateSeasonalContract(
        contract,
      ),
    ).toEqual([]));
  it("rejects reversed dates and negative money", () => {
    const issues =
      validateSeasonalContract(
        {
          ...contract,
          startDate:
            "2027-10-01",
          endDate:
            "2027-05-01",
          baseRate: -1,
          deposit: -2,
        },
      );
    expect(
      issues.map(
        (item) =>
          item.field,
      ),
    ).toEqual(
      expect.arrayContaining(
        [
          "endDate",
          "baseRate",
          "deposit",
        ],
      ),
    );
  });
  it("calculates overlapping minutes with touching windows excluded", () => {
    expect(
      overlapMinutes(
        "2027-01-01T10:00:00Z",
        "2027-01-01T11:00:00Z",
        "2027-01-01T10:30:00Z",
        "2027-01-01T12:00:00Z",
      ),
    ).toBe(30);
    expect(
      overlapMinutes(
        "2027-01-01T10:00:00Z",
        "2027-01-01T11:00:00Z",
        "2027-01-01T11:00:00Z",
        "2027-01-01T12:00:00Z",
      ),
    ).toBe(0);
  });
  it("detects an equipment blackout", () => {
    const issues =
      yardMovementIssues(
        {
          ...movement,
          scheduledStart:
            "2027-06-01T12:20:00Z",
          scheduledEnd:
            "2027-06-01T12:40:00Z",
        },
        [],
        [equipment],
      );
    expect(
      issues.some(
        (item) =>
          item.message.includes(
            "unavailable",
          ),
      ),
    ).toBe(true);
  });
  it("detects an overlapping equipment assignment", () => {
    const candidate = {
      ...movement,
      id: "move_2",
      scheduledStart:
        "2027-06-01T10:30:00Z",
      scheduledEnd:
        "2027-06-01T11:30:00Z",
    };
    expect(
      yardMovementIssues(
        candidate,
        [movement],
        [equipment],
      ).some((item) =>
        item.message.includes(
          "overlapping",
        ),
      ),
    ).toBe(true);
  });
  it("reports missing equipment", () =>
    expect(
      yardMovementIssues(
        movement,
        [],
        [],
      ).map(
        (item) =>
          item.field,
      ),
    ).toContain(
      "equipmentId",
    ));
});

describe("documents, prices, and waitlist", () => {
  it.each([
    [
      "2027-02-20",
      "2027-02-01T00:00:00Z",
      "expiring",
    ],
    [
      "2026-12-01",
      "2027-02-01T00:00:00Z",
      "expired",
    ],
    [
      "2028-01-01",
      "2027-02-01T00:00:00Z",
      "current",
    ],
    [
      undefined,
      "2027-02-01T00:00:00Z",
      "current",
    ],
  ])(
    "derives document expiry %s",
    (
      expiry,
      now,
      status,
    ) =>
      expect(
        documentStatus(
          expiry,
          now,
        ),
      ).toBe(status),
  );
  it("applies ordered rate adjustments and tax", () => {
    const rules: RateRule[] =
      [
        {
          id: "weekly",
          name: "Weekly discount",
          priority: 1,
          enabled: true,
          appliesTo:
            "transient",
          adjustmentType:
            "percent",
          adjustment:
            -10,
          minimumNights: 7,
        },
        {
          id: "premium",
          name: "Premium dock",
          priority: 2,
          enabled: true,
          appliesTo:
            "transient",
          adjustmentType:
            "fixed",
          adjustment: 50,
          slipTags: [
            "premium",
          ],
        },
      ];
    const quote =
      quoteRate(
        100,
        "2027-06-01",
        "2027-06-08",
        rules,
        {
          customerTags:
            [],
          slipTags: [
            "premium",
          ],
        },
        0.1,
        "2027-05-01T00:00:00Z",
      );
    expect(
      quote.baseAmount,
    ).toBe(700);
    expect(
      quote.adjustments,
    ).toHaveLength(2);
    expect(
      quote.total,
    ).toBeCloseTo(748);
  });
  it("ignores a rate rule whose tags do not match", () => {
    const rules: RateRule[] =
      [
        {
          id: "member",
          name: "Member",
          priority: 1,
          enabled: true,
          appliesTo:
            "transient",
          adjustmentType:
            "percent",
          adjustment:
            -10,
          customerTags: [
            "member",
          ],
        },
      ];
    expect(
      quoteRate(
        100,
        "2027-06-01",
        "2027-06-03",
        rules,
        {
          customerTags:
            [],
          slipTags: [],
        },
        0,
        "2027-05-01",
      ).total,
    ).toBe(200);
  });
  it("scores urgent, flexible, deposit-ready demand higher", () => {
    const normal =
      scoreWaitlist(
        {
          createdAt:
            "2027-01-01",
          desiredStart:
            "2027-06-20",
          priority:
            "normal",
          customerStayCount: 0,
          flexibleDates: false,
          flexibleSlip: false,
          depositReady: false,
        },
        "2027-06-01",
      );
    const urgent =
      scoreWaitlist(
        {
          createdAt:
            "2027-01-01",
          desiredStart:
            "2027-06-20",
          priority:
            "emergency",
          customerStayCount: 3,
          flexibleDates: true,
          flexibleSlip: true,
          depositReady: true,
        },
        "2027-06-01",
      );
    expect(
      urgent,
    ).toBeGreaterThan(
      normal + 100,
    );
  });
  it("expires only open offers past their deadline", () => {
    const offers: WaitlistOffer[] =
      [
        {
          id: "offer_1",
          waitlistId:
            "wait_1",
          slipId:
            "slip_1",
          offeredAt:
            "2027-01-01",
          expiresAt:
            "2027-01-02",
          quotedAmount: 100,
          status: "open",
        },
        {
          id: "offer_2",
          waitlistId:
            "wait_2",
          slipId:
            "slip_2",
          offeredAt:
            "2027-01-01",
          expiresAt:
            "2027-01-02",
          quotedAmount: 100,
          status:
            "accepted",
        },
      ];
    expect(
      expireOffers(
        offers,
        "2027-01-03",
      ).map(
        (item) =>
          item.status,
      ),
    ).toEqual([
      "expired",
      "accepted",
    ]);
  });
});

describe("utilities and access control", () => {
  it("calculates metered consumption with multiplier", () =>
    expect(
      meterConsumption(
        priorReading,
        currentReading,
        meter,
      ),
    ).toBe(125));
  it("rejects decreasing readings", () =>
    expect(() =>
      meterConsumption(
        currentReading,
        {
          ...currentReading,
          id: "read_3",
          readAt:
            "2027-06-03",
          reading: 100,
        },
        meter,
      ),
    ).toThrow(
      "cannot decrease",
    ));
  it("rejects out-of-order readings", () =>
    expect(() =>
      meterConsumption(
        currentReading,
        priorReading,
        meter,
      ),
    ).toThrow(
      "must be later",
    ));
  it("validates access credential assignment", () => {
    const credential: AccessCredential =
      {
        id: "key_1",
        kind: "key",
        identifier: "",
        issuedAt:
          "2027-06-01",
        deposit: -1,
        accessZones: [
          "dock",
        ],
        status: "issued",
      };
    expect(
      credentialIssues(
        credential,
      ).map(
        (item) =>
          item.field,
      ),
    ).toEqual(
      expect.arrayContaining(
        [
          "identifier",
          "customerId",
          "deposit",
        ],
      ),
    );
  });
  it("rejects dual credential assignees", () => {
    const credential: AccessCredential =
      {
        id: "key_1",
        customerId:
          "customer_1",
        staffId:
          "staff_1",
        kind: "fob",
        identifier:
          "DEMO",
        issuedAt:
          "2027-06-01",
        deposit: 0,
        accessZones: [],
        status: "issued",
      };
    expect(
      credentialIssues(
        credential,
      ).map(
        (item) =>
          item.field,
      ),
    ).toContain(
      "staffId",
    );
  });
});

describe("repair estimates and labor", () => {
  it("calculates estimate subtotal, selective tax, and total", () => {
    expect(
      estimateSubtotal(
        estimate,
      ),
    ).toBe(270);
    expect(
      estimateTax(
        estimate,
      ),
    ).toBe(2);
    expect(
      estimateTotal(
        estimate,
      ),
    ).toBe(272);
  });
  it("calculates labor duration after breaks", () => {
    const entry: LaborEntry =
      {
        id: "labor_1",
        workOrderId:
          "wo_1",
        technicianId:
          "tech_1",
        startedAt:
          "2027-06-01T10:00:00Z",
        endedAt:
          "2027-06-01T12:30:00Z",
        breakMinutes: 30,
        billable: true,
        rate: 100,
        note: "",
      };
    expect(
      laborDurationHours(
        entry,
      ),
    ).toBe(2);
    expect(
      laborCharge([
        entry,
        {
          ...entry,
          id: "labor_2",
          billable: false,
        },
      ]),
    ).toBe(200);
  });
  it("returns zero duration for an active timer", () => {
    const entry: LaborEntry =
      {
        id: "labor_1",
        workOrderId:
          "wo_1",
        technicianId:
          "tech_1",
        startedAt:
          "2027-06-01T10:00:00Z",
        breakMinutes: 0,
        billable: true,
        rate: 100,
        note: "",
      };
    expect(
      laborDurationHours(
        entry,
      ),
    ).toBe(0);
  });
  it("detects technician schedule overlap", () => {
    const first: TechnicianAssignment =
      {
        id: "assign_1",
        technicianId:
          "tech_1",
        workOrderId:
          "wo_1",
        start:
          "2027-06-01T10:00:00Z",
        end: "2027-06-01T12:00:00Z",
        role: "lead",
        state: "active",
      };
    expect(
      technicianConflict(
        {
          ...first,
          id: "assign_2",
          start:
            "2027-06-01T11:00:00Z",
        },
        [first],
      )?.id,
    ).toBe("assign_1");
  });
});

describe("inventory and purchasing", () => {
  it("computes available stock", () =>
    expect(
      availableQuantity(
        part,
      ),
    ).toBe(5));
  it("suggests reorder quantities at threshold", () =>
    expect(
      reorderSuggestions(
        [part],
      ),
    ).toEqual([
      {
        partId: "part_1",
        quantity: 10,
        reason:
          "Pump gasket has 5 each available at a reorder point of 5.",
      },
    ]));
  it("receives and consumes stock", () => {
    const receive: InventoryMovement =
      {
        id: "move_1",
        partId: "part_1",
        kind: "receive",
        quantity: 4,
        occurredAt:
          "2027-06-01",
        reason:
          "PO receipt",
      };
    expect(
      applyInventoryMovement(
        part,
        receive,
      ).quantityOnHand,
    ).toBe(12);
    expect(
      applyInventoryMovement(
        part,
        {
          ...receive,
          kind: "consume",
          quantity: 3,
        },
      ).quantityOnHand,
    ).toBe(5);
  });
  it("prevents negative stock", () => {
    const movement: InventoryMovement =
      {
        id: "move_1",
        partId: "part_1",
        kind: "consume",
        quantity: 9,
        occurredAt:
          "2027-06-01",
        reason:
          "work order",
      };
    expect(() =>
      applyInventoryMovement(
        part,
        movement,
      ),
    ).toThrow(
      "negative stock",
    );
  });
  it("calculates purchase order value", () =>
    expect(
      purchaseOrderTotal(
        po,
      ),
    ).toBe(49));
  it.each([
    [0, "submitted"],
    [5, "partial"],
    [10, "received"],
  ])(
    "derives receipt status for %s units",
    (
      receivedQuantity,
      expected,
    ) =>
      expect(
        derivePurchaseOrderStatus(
          {
            ...po,
            lines: [
              {
                ...po
                  .lines[0],
                receivedQuantity,
              },
            ],
          },
        ),
      ).toBe(expected),
  );
});

describe("fuel reconciliation and retail", () => {
  it("flags variance outside tolerance", () =>
    expect(
      fuelVariance(tank),
    ).toEqual({
      gallons: -200,
      percent: -4,
      outsideTolerance: true,
    }));
  it("accepts a valid delivery", () =>
    expect(
      fuelDeliveryIssues(
        delivery,
        tank,
      ),
    ).toEqual([]));
  it("rejects impossible delivery gauges and quantities", () => {
    const issues =
      fuelDeliveryIssues(
        {
          ...delivery,
          netGallons: 1100,
          endingGauge: 11000,
        },
        tank,
      );
    expect(
      issues.map(
        (item) =>
          item.field,
      ),
    ).toEqual(
      expect.arrayContaining(
        [
          "grossGallons",
          "endingGauge",
        ],
      ),
    );
  });
  it("builds retail price with optional discounts", () => {
    const price = {
      id: "price_1",
      fuelType:
        "diesel" as const,
      effectiveAt:
        "2027-06-01",
      costPerGallon: 3,
      marginPerGallon: 1,
      federalTax: 0.2,
      stateTax: 0.3,
      localTax: 0.1,
      memberDiscount: 0.2,
      cashDiscount: 0.1,
    };
    expect(
      retailFuelPrice(
        price,
      ),
    ).toBeCloseTo(4.6);
    expect(
      retailFuelPrice(
        price,
        true,
        true,
      ),
    ).toBeCloseTo(4.3);
  });
});

describe("point of sale, credit, refunds, and aging", () => {
  it("calculates POS amounts and remaining balance", () => {
    expect(
      posSubtotal(
        transaction,
      ),
    ).toBe(20);
    expect(
      posTax(
        transaction,
      ),
    ).toBe(2);
    expect(
      posTotal(
        transaction,
      ),
    ).toBe(22);
    expect(
      posTendered(
        transaction,
      ),
    ).toBe(10);
    expect(
      posBalance(
        transaction,
      ),
    ).toBe(12);
  });
  it("applies and closes a credit memo", () => {
    const credit: CreditMemo =
      {
        id: "credit_1",
        customerId:
          "customer_1",
        number:
          "CM-DEMO-1",
        issuedAt:
          "2027-06-01",
        amount: 50,
        remainingAmount: 50,
        reason: "demo",
        state: "active",
      };
    expect(
      applyCredit(
        credit,
        20,
      ).remainingAmount,
    ).toBe(30);
    expect(
      applyCredit(
        credit,
        50,
      ).state,
    ).toBe("closed");
    expect(() =>
      applyCredit(
        credit,
        60,
      ),
    ).toThrow("exceeds");
  });
  it("prevents refunds above payment balance", () => {
    const refund: Refund =
      {
        id: "refund_2",
        paymentId:
          "pay_1",
        amount: 70,
        refundedAt:
          "2027-06-01",
        method:
          "original",
        reference:
          "demo",
        reason:
          "adjustment",
        state: "pending",
      };
    const prior: Refund[] =
      [
        {
          ...refund,
          id: "refund_1",
          amount: 40,
          state:
            "approved",
        },
      ];
    expect(
      validateRefund(
        refund,
        100,
        prior,
      ).map(
        (item) =>
          item.field,
      ),
    ).toContain(
      "amount",
    );
  });
  it.each([
    [
      "2027-06-30",
      100,
      "2027-06-01",
      "current",
    ],
    [
      "2027-05-20",
      100,
      "2027-06-01",
      "1-30",
    ],
    [
      "2027-04-15",
      100,
      "2027-06-01",
      "31-60",
    ],
    [
      "2027-03-15",
      100,
      "2027-06-01",
      "61-90",
    ],
    [
      "2027-01-01",
      100,
      "2027-06-01",
      "90+",
    ],
    [
      "2027-01-01",
      0,
      "2027-06-01",
      "settled",
    ],
  ])(
    "places due %s in %s",
    (
      dueAt,
      balance,
      asOf,
      expected,
    ) =>
      expect(
        agingBucket(
          dueAt,
          balance,
          asOf,
        ),
      ).toBe(expected),
  );
});

describe("safety, environmental, and staffing controls", () => {
  it("requires factual incident details", () => {
    const incident: Incident =
      {
        id: "incident_1",
        occurredAt:
          "2027-06-01T10:00:00Z",
        reportedAt:
          "2027-06-01T09:00:00Z",
        location: "",
        severity: "high",
        category:
          "property",
        peopleInvolved:
          [],
        vesselIds: [],
        description:
          "short",
        immediateAction:
          "",
        followUp: "",
        status: "open",
        reportable: false,
        attachments: [],
      };
    expect(
      incidentIssues(
        incident,
      ).map(
        (item) =>
          item.field,
      ),
    ).toEqual(
      expect.arrayContaining(
        [
          "location",
          "description",
          "immediateAction",
          "reportedAt",
        ],
      ),
    );
  });
  it("calculates inspection completion and failures", () => {
    expect(
      inspectionCompletion(
        inspection,
      ),
    ).toBeCloseTo(2 / 3);
    expect(
      failedInspectionItems(
        inspection,
      ),
    ).toHaveLength(1);
  });
  it("calculates paid shift hours after breaks", () => {
    const shift: StaffShift =
      {
        id: "shift_1",
        staffId:
          "staff_1",
        start:
          "2027-06-01T08:00:00Z",
        end: "2027-06-01T17:00:00Z",
        station: "dock",
        status:
          "confirmed",
        breaks: [
          {
            start:
              "2027-06-01T12:00:00Z",
            end: "2027-06-01T12:30:00Z",
          },
        ],
        note: "",
      };
    expect(
      shiftPaidHours(
        shift,
      ),
    ).toBe(8.5);
    expect(
      shiftConflicts(
        {
          ...shift,
          id: "shift_2",
          start:
            "2027-06-01T16:00:00Z",
        },
        [shift],
      ),
    ).toHaveLength(1);
  });
});

describe("notifications and reporting", () => {
  it("renders known values and marks missing values", () =>
    expect(
      renderNotification(
        "Hello {{name}}, slip {{slip}}.",
        {
          name: "Demo Guest",
        },
      ),
    ).toBe(
      "Hello Demo Guest, slip [missing:slip].",
    ));
  it("returns scheduled notifications that are due", () => {
    const items: Notification[] =
      [
        {
          id: "note_1",
          channel:
            "in-app",
          recipientType:
            "staff",
          recipientId:
            "staff_1",
          template: "x",
          subject: "x",
          body: "x",
          scheduledAt:
            "2027-01-01",
          status:
            "scheduled",
        },
        {
          id: "note_2",
          channel:
            "in-app",
          recipientType:
            "staff",
          recipientId:
            "staff_1",
          template: "x",
          subject: "x",
          body: "x",
          scheduledAt:
            "2028-01-01",
          status:
            "scheduled",
        },
      ];
    expect(
      dueNotifications(
        items,
        "2027-06-01",
      ).map(
        (item) =>
          item.id,
      ),
    ).toEqual([
      "note_1",
    ]);
  });
  it("applies equality, numeric, contains, in, and between filters", () => {
    const row = {
      status: "open",
      amount: 15,
      name: "Aster Wake",
    };
    expect(
      applyReportFilter(
        row,
        {
          key: "status",
          operator: "eq",
          value: "open",
        },
      ),
    ).toBe(true);
    expect(
      applyReportFilter(
        row,
        {
          key: "amount",
          operator: "gt",
          value: 10,
        },
      ),
    ).toBe(true);
    expect(
      applyReportFilter(
        row,
        {
          key: "name",
          operator:
            "contains",
          value: "wake",
        },
      ),
    ).toBe(true);
    expect(
      applyReportFilter(
        row,
        {
          key: "status",
          operator: "in",
          value: [
            "open",
            "closed",
          ],
        },
      ),
    ).toBe(true);
    expect(
      applyReportFilter(
        row,
        {
          key: "amount",
          operator:
            "between",
          value: [
            10, 20,
          ],
        },
      ),
    ).toBe(true);
  });
  it("filters and sorts report rows", () => {
    const report: ReportDefinition =
      {
        id: "report_1",
        name: "Open balances",
        category:
          "finance",
        columns: [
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
            operator:
              "eq",
            value:
              "open",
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
    expect(
      runReport(
        [
          {
            status:
              "open",
            amount: 2,
          },
          {
            status:
              "closed",
            amount: 9,
          },
          {
            status:
              "open",
            amount: 10,
          },
        ],
        report,
      ).map(
        (row) =>
          row.amount,
      ),
    ).toEqual([10, 2]);
  });
});

describe("CSV, audit revisions, backup, and timeline", () => {
  it("parses quoted CSV including escaped quotes", () =>
    expect(
      parseCsv(
        'name,note\r\n"Wake, Aster","said ""hello"""',
      ),
    ).toEqual([
      ["name", "note"],
      [
        "Wake, Aster",
        'said "hello"',
      ],
    ]));
  it("rejects unclosed CSV quotes", () =>
    expect(() =>
      parseCsv(
        'name\n"unclosed',
      ),
    ).toThrow(
      "unclosed",
    ));
  it("exports safe RFC-style CSV", () =>
    expect(
      toCsv(
        [
          {
            name: "Wake, Aster",
            note: "line\nbreak",
          },
        ],
        ["name", "note"],
      ),
    ).toBe(
      'name,note\r\n"Wake, Aster","line\nbreak"',
    ));
  it("detects only changed object fields", () =>
    expect(
      changedFields(
        {
          name: "A",
          count: 1,
        },
        {
          name: "B",
          count: 1,
        },
      ),
    ).toEqual(["name"]));
  it("restores a prior audit snapshot", () => {
    const revision: AuditRevision<{
      name: string;
    }> = {
      id: "rev_1",
      entity: "boat",
      entityId: "boat_1",
      version: 2,
      at: "2027-01-01",
      actorId: "staff_1",
      action: "update",
      before: {
        name: "Before",
      },
      after: {
        name: "After",
      },
      changedFields: [
        "name",
      ],
    };
    expect(
      restoreRevision(
        {
          name: "After",
        },
        revision,
      ),
    ).toEqual({
      name: "Before",
    });
  });
  it("produces stable checksums independent of object insertion order", () =>
    expect(
      stableChecksum({
        b: 2,
        a: 1,
      }),
    ).toBe(
      stableChecksum({
        a: 1,
        b: 2,
      }),
    ));
  it("validates backup checksum and schema", () => {
    const backup: BackupEnvelope<{
      boats: string[];
    }> = {
      schemaVersion: 2,
      exportedAt:
        "2027-01-01T00:00:00Z",
      applicationVersion:
        "1",
      checksum:
        "incorrect",
      recordCounts: {
        boats: 0,
      },
      data: {
        boats: [],
      },
    };
    expect(
      validateBackup(
        backup,
        1,
      ).map(
        (item) =>
          item.field,
      ),
    ).toEqual([
      "schemaVersion",
      "checksum",
    ]);
  });
  it("filters and sorts berth timeline windows", () => {
    const windows = [
      {
        slipId: "slip_2",
        startDate:
          "2027-06-02",
        endDate:
          "2027-06-04",
        sourceType:
          "reservation" as const,
        sourceId:
          "res_2",
        label: "B",
        color: "blue",
      },
      {
        slipId: "slip_1",
        startDate:
          "2027-06-01",
        endDate:
          "2027-06-03",
        sourceType:
          "maintenance" as const,
        sourceId:
          "maint_1",
        label: "A",
        color: "gray",
      },
      {
        slipId: "slip_3",
        startDate:
          "2027-07-01",
        endDate:
          "2027-07-02",
        sourceType:
          "closure" as const,
        sourceId:
          "close_1",
        label: "C",
        color: "red",
      },
    ];
    expect(
      berthWindowsForRange(
        windows,
        "2027-06-01",
        "2027-06-05",
      ).map(
        (item) =>
          item.slipId,
      ),
    ).toEqual([
      "slip_1",
      "slip_2",
    ]);
  });
});
