import {
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  agingBucket,
  applyInventoryMovement,
  availableQuantity,
  can,
  credentialIssues,
  documentStatus,
  estimateTotal,
  fuelDeliveryIssues,
  fuelVariance,
  incidentIssues,
  meterConsumption,
  parseCsv,
  posTotal,
  purchaseOrderTotal,
  quoteRate,
  reorderSuggestions,
  retailFuelPrice,
  rolePolicies,
  runReport,
  scoreWaitlist,
  shiftPaidHours,
  stableChecksum,
  toCsv,
  validateBackup,
  validateSeasonalContract,
  yardMovementIssues,
  type AccessCredential,
  type BackupEnvelope,
  type FuelDelivery,
  type FuelPrice,
  type FuelTank,
  type Incident,
  type InventoryMovement,
  type InventoryPart,
  type MeterReading,
  type PosTransaction,
  type PurchaseOrder,
  type RateRule,
  type RepairEstimate,
  type ReportDefinition,
  type Role,
  type SeasonalContract,
  type StaffShift,
  type UtilityMeter,
  type YardEquipment,
  type YardMovement,
} from "../advanced";
import {
  money,
  type ValidationIssue,
} from "../domain";
import { useStore } from "../store";
import {
  Badge,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  statusTone,
} from "../ui";

type Workspace =
  | "planning"
  | "utilities"
  | "contracts"
  | "yard"
  | "compliance"
  | "service"
  | "inventory"
  | "fuel"
  | "finance"
  | "safety"
  | "staff"
  | "access"
  | "data";
const workspaces: {
  id: Workspace;
  label: string;
  description: string;
}[] = [
  {
    id: "planning",
    label:
      "Berth planner",
    description:
      "Visual occupancy and conflict review",
  },
  {
    id: "utilities",
    label: "Utilities",
    description:
      "Meter readings and consumption",
  },
  {
    id: "contracts",
    label: "Contracts",
    description:
      "Seasonal and storage agreements",
  },
  {
    id: "yard",
    label:
      "Yard schedule",
    description:
      "Launch, haul, and equipment planning",
  },
  {
    id: "compliance",
    label: "Compliance",
    description:
      "Insurance and registration expiry",
  },
  {
    id: "service",
    label:
      "Service desk",
    description:
      "Estimates, approvals, and labor",
  },
  {
    id: "inventory",
    label: "Inventory",
    description:
      "Parts, purchasing, and reorder",
  },
  {
    id: "fuel",
    label:
      "Fuel control",
    description:
      "Tank reconciliation and pricing",
  },
  {
    id: "finance",
    label:
      "Finance control",
    description:
      "Aging, POS, credits, and refunds",
  },
  {
    id: "safety",
    label: "Safety logs",
    description:
      "Incidents and environmental response",
  },
  {
    id: "staff",
    label:
      "Staff schedule",
    description:
      "Shifts, skills, and permissions",
  },
  {
    id: "access",
    label:
      "Keys & access",
    description:
      "Issued credentials and deposits",
  },
  {
    id: "data",
    label: "Data tools",
    description:
      "Reports, CSV, backup, and restore",
  },
];

const now =
  "2026-11-29T12:00:00Z";
const rateRules: RateRule[] =
  [
    {
      id: "rate_week",
      name: "Seven-night stay",
      priority: 10,
      enabled: true,
      appliesTo:
        "transient",
      adjustmentType:
        "percent",
      adjustment: -8,
      minimumNights: 7,
    },
    {
      id: "rate_holiday",
      name: "Holiday operations",
      priority: 20,
      enabled: true,
      appliesTo:
        "transient",
      adjustmentType:
        "fixed",
      adjustment: 45,
      startDate:
        "2026-11-25",
      endDate:
        "2026-12-03",
    },
    {
      id: "rate_returning",
      name: "Returning guest",
      priority: 30,
      enabled: true,
      appliesTo:
        "transient",
      adjustmentType:
        "percent",
      adjustment: -4,
      customerTags: [
        "returning",
      ],
    },
  ];
const equipment: YardEquipment[] =
  [
    {
      id: "lift_main",
      name: "Main travel lift",
      kind: "travel-lift",
      maxWeightLb: 70000,
      maxBeamFt: 19,
      unavailableWindows:
        [
          {
            start:
              "2026-12-02T12:00:00Z",
            end: "2026-12-02T14:00:00Z",
            reason:
              "Monthly inspection",
          },
        ],
      inspectionDue:
        "2026-12-15",
    },
    {
      id: "fork_dry",
      name: "Dry-stack forklift",
      kind: "forklift",
      maxWeightLb: 18000,
      maxBeamFt: 12,
      unavailableWindows:
        [],
      inspectionDue:
        "2027-01-10",
    },
  ];
const initialMovements: YardMovement[] =
  [
    {
      id: "move_demo_1",
      boatId:
        "boat_aster",
      kind: "haul",
      scheduledStart:
        "2026-12-02T09:00:00Z",
      scheduledEnd:
        "2026-12-02T10:00:00Z",
      equipmentId:
        "lift_main",
      operatorId:
        "staff_casey",
      origin: "A-02",
      destination:
        "Yard A-14",
      status:
        "scheduled",
      checklistComplete: false,
      notes:
        "Pressure wash requested.",
    },
    {
      id: "move_demo_2",
      boatId:
        "boat_meridian",
      kind: "launch",
      scheduledStart:
        "2026-12-02T10:30:00Z",
      scheduledEnd:
        "2026-12-02T11:15:00Z",
      equipmentId:
        "lift_main",
      operatorId:
        "staff_casey",
      origin:
        "Yard B-03",
      destination:
        "Launch well",
      status:
        "scheduled",
      checklistComplete: true,
      notes: "",
    },
  ];
const initialParts: InventoryPart[] =
  [
    {
      id: "part_impeller",
      sku: "ENG-IMP-100",
      name: "Raw-water impeller",
      category: "Engine",
      unit: "each",
      quantityOnHand: 5,
      quantityCommitted: 3,
      reorderPoint: 3,
      reorderQuantity: 8,
      unitCost: 24,
      retailPrice: 48,
      taxable: true,
      location: "A-12",
      vendorId:
        "vendor_coastal",
    },
    {
      id: "part_zinc",
      sku: "HUL-ZNC-220",
      name: "Shaft zinc 1¼″",
      category: "Hull",
      unit: "each",
      quantityOnHand: 12,
      quantityCommitted: 4,
      reorderPoint: 6,
      reorderQuantity: 12,
      unitCost: 18.5,
      retailPrice: 36,
      taxable: true,
      location: "B-04",
      vendorId:
        "vendor_coastal",
    },
    {
      id: "part_hose",
      sku: "PLB-HOSE-075",
      name: "Marine sanitation hose",
      category:
        "Plumbing",
      unit: "foot",
      quantityOnHand: 18,
      quantityCommitted: 12,
      reorderPoint: 10,
      reorderQuantity: 25,
      unitCost: 7.25,
      retailPrice: 14.5,
      taxable: true,
      location: "C-02",
      vendorId:
        "vendor_harbor",
    },
  ];
const tanks: FuelTank[] =
  [
    {
      id: "tank_diesel",
      fuelType: "diesel",
      name: "Diesel Tank 1",
      capacityGallons: 12000,
      measuredGallons: 6740,
      bookGallons: 6812,
      lowLevelGallons: 1800,
      lastMeasuredAt:
        now,
      varianceTolerancePercent: 1.5,
    },
    {
      id: "tank_gas",
      fuelType:
        "gasoline",
      name: "Gasoline Tank 1",
      capacityGallons: 9000,
      measuredGallons: 4215,
      bookGallons: 4201,
      lowLevelGallons: 1500,
      lastMeasuredAt:
        now,
      varianceTolerancePercent: 1.5,
    },
  ];
const fuelPrices: FuelPrice[] =
  [
    {
      id: "price_diesel",
      fuelType: "diesel",
      effectiveAt: now,
      costPerGallon: 3.28,
      marginPerGallon: 0.88,
      federalTax: 0.244,
      stateTax: 0.32,
      localTax: 0.06,
      memberDiscount: 0.1,
      cashDiscount: 0.05,
    },
    {
      id: "price_gas",
      fuelType:
        "gasoline",
      effectiveAt: now,
      costPerGallon: 3.01,
      marginPerGallon: 0.84,
      federalTax: 0.184,
      stateTax: 0.3,
      localTax: 0.06,
      memberDiscount: 0.1,
      cashDiscount: 0.05,
    },
  ];
const shifts: StaffShift[] =
  [
    {
      id: "shift_1",
      staffId:
        "staff_casey",
      start:
        "2026-11-29T07:00:00Z",
      end: "2026-11-29T15:30:00Z",
      station: "service",
      status:
        "confirmed",
      breaks: [
        {
          start:
            "2026-11-29T11:30:00Z",
          end: "2026-11-29T12:00:00Z",
        },
      ],
      note: "Lift operator",
    },
    {
      id: "shift_2",
      staffId:
        "staff_morgan",
      start:
        "2026-11-29T09:00:00Z",
      end: "2026-11-29T17:00:00Z",
      station: "dock",
      status:
        "confirmed",
      breaks: [
        {
          start:
            "2026-11-29T13:00:00Z",
          end: "2026-11-29T13:30:00Z",
        },
      ],
      note: "Closing walk",
    },
    {
      id: "shift_3",
      staffId:
        "staff_river",
      start:
        "2026-11-29T12:00:00Z",
      end: "2026-11-29T20:00:00Z",
      station: "fuel",
      status: "planned",
      breaks: [],
      note: "Evening fuel dock",
    },
  ];
const credentials: AccessCredential[] =
  [
    {
      id: "key_1",
      customerId:
        "cus_elm",
      kind: "fob",
      identifier:
        "DEMO-F104",
      issuedAt:
        "2026-11-27",
      expiresAt:
        "2026-12-04",
      deposit: 25,
      accessZones: [
        "main-gate",
        "dock-a",
      ],
      status: "issued",
    },
    {
      id: "key_2",
      staffId:
        "staff_casey",
      kind: "key",
      identifier:
        "DEMO-K021",
      issuedAt:
        "2026-01-03",
      deposit: 0,
      accessZones: [
        "service",
        "yard",
        "fuel-emergency",
      ],
      status: "issued",
    },
    {
      id: "key_3",
      kind: "card",
      identifier:
        "DEMO-C018",
      issuedAt:
        "2026-06-01",
      returnedAt:
        "2026-10-14",
      deposit: 25,
      accessZones: [
        "main-gate",
      ],
      status: "returned",
    },
  ];

function Issues({
  issues,
}: {
  issues: ValidationIssue[];
}) {
  if (!issues.length)
    return (
      <Notice tone="success">
        Validation passed
        with no blocking
        issues.
      </Notice>
    );
  return (
    <Notice tone="error">
      <strong>
        {issues.length}{" "}
        issue
        {issues.length ===
        1
          ? ""
          : "s"}
        :
      </strong>
      <ul>
        {issues.map(
          (
            issue,
            index,
          ) => (
            <li
              key={`${issue.field}-${index}`}
            >
              <strong>
                {
                  issue.field
                }
              </strong>{" "}
              —{" "}
              {
                issue.message
              }
            </li>
          ),
        )}
      </ul>
    </Notice>
  );
}

function WorkspaceCard({
  title,
  eyebrow,
  children,
  actions,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="panel advanced-card">
      <div className="panel__heading">
        <div>
          <span className="eyebrow">
            {eyebrow}
          </span>
          <h2>
            {title}
          </h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function PlanningWorkspace() {
  const { data } =
    useStore();
  const [
    start,
    setStart,
  ] = useState(
    "2026-11-27",
  );
  const days =
    Array.from(
      { length: 14 },
      (_, index) => {
        const date =
          new Date(
            `${start}T12:00:00Z`,
          );
        date.setUTCDate(
          date.getUTCDate() +
            index,
        );
        return date
          .toISOString()
          .slice(0, 10);
      },
    );
  return (
    <div className="advanced-grid advanced-grid--full">
      <WorkspaceCard
        eyebrow="Fourteen-day horizon"
        title="Visual occupancy timeline"
        actions={
          <Field label="Timeline begins">
            <input
              type="date"
              value={
                start
              }
              onChange={(
                event,
              ) =>
                setStart(
                  event
                    .target
                    .value,
                )
              }
            />
          </Field>
        }
      >
        <div
          className="timeline"
          role="grid"
          aria-label="Slip occupancy timeline"
        >
          <div className="timeline__header">
            <span>
              Slip
            </span>
            {days.map(
              (day) => (
                <time
                  key={
                    day
                  }
                  dateTime={
                    day
                  }
                >
                  {new Date(
                    `${day}T12:00:00Z`,
                  ).toLocaleDateString(
                    "en",
                    {
                      month:
                        "short",
                      day: "numeric",
                    },
                  )}
                </time>
              ),
            )}
          </div>
          {data.slips.map(
            (slip) => (
              <div
                className="timeline__row"
                key={
                  slip.id
                }
              >
                <strong>
                  Dock{" "}
                  {
                    slip.dock
                  }{" "}
                  ·{" "}
                  {
                    slip.number
                  }
                </strong>
                {days.map(
                  (
                    day,
                  ) => {
                    const reservation =
                      data.reservations.find(
                        (
                          item,
                        ) =>
                          item.slipId ===
                            slip.id &&
                          item.startDate <=
                            day &&
                          day <
                            item.endDate &&
                          ![
                            "cancelled",
                            "completed",
                          ].includes(
                            item.status,
                          ),
                      );
                    const state =
                      slip.status ===
                      "maintenance"
                        ? "maintenance"
                        : reservation
                          ? "occupied"
                          : "open";
                    return (
                      <span
                        key={
                          day
                        }
                        className={`timeline__cell timeline__cell--${state}`}
                        title={`${day}: ${state}`}
                      >
                        {reservation
                          ? "●"
                          : state ===
                              "maintenance"
                            ? "×"
                            : ""}
                      </span>
                    );
                  },
                )}
              </div>
            ),
          )}
        </div>
        <div className="timeline-legend">
          <span>
            <i className="legend-open" />
            Open
          </span>
          <span>
            <i className="legend-occupied" />
            Reserved or
            occupied
          </span>
          <span>
            <i className="legend-maintenance" />
            Maintenance
          </span>
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Rate engine"
        title="Quote preview"
      >
        <QuoteCalculator />
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Demand intelligence"
        title="Waitlist scoring"
      >
        <div className="score-list">
          {data.waitlist.map(
            (entry) => {
              const customer =
                data.customers.find(
                  (
                    item,
                  ) =>
                    item.id ===
                    entry.customerId,
                );
              const score =
                scoreWaitlist(
                  {
                    createdAt:
                      entry.createdAt,
                    desiredStart:
                      entry.desiredStart,
                    priority:
                      entry.priority,
                    customerStayCount:
                      data.reservations.filter(
                        (
                          item,
                        ) =>
                          data.boats.find(
                            (
                              boat,
                            ) =>
                              boat.id ===
                              item.boatId,
                          )
                            ?.customerId ===
                            entry.customerId &&
                          item.status ===
                            "completed",
                      )
                        .length,
                    flexibleDates: true,
                    flexibleSlip: true,
                    depositReady: false,
                  },
                  now,
                );
              return (
                <div
                  key={
                    entry.id
                  }
                >
                  <div>
                    <strong>
                      {
                        customer?.name
                      }
                    </strong>
                    <span>
                      {
                        entry.desiredStart
                      }{" "}
                      →{" "}
                      {
                        entry.desiredEnd
                      }
                    </span>
                  </div>
                  <output>
                    {score.toFixed(
                      1,
                    )}
                  </output>
                </div>
              );
            },
          )}
        </div>
      </WorkspaceCard>
    </div>
  );
}

function QuoteCalculator() {
  const [
    nightly,
    setNightly,
  ] = useState(105);
  const [
    arrival,
    setArrival,
  ] = useState(
    "2026-11-29",
  );
  const [
    departure,
    setDeparture,
  ] = useState(
    "2026-12-07",
  );
  const [
    returning,
    setReturning,
  ] = useState(true);
  const quote = useMemo(
    () =>
      quoteRate(
        nightly,
        arrival,
        departure,
        rateRules,
        {
          customerTags:
            returning
              ? [
                  "returning",
                ]
              : [],
          slipTags: [],
        },
        0.0725,
        now,
      ),
    [
      nightly,
      arrival,
      departure,
      returning,
    ],
  );
  return (
    <div className="compact-form">
      <div className="form-grid">
        <Field label="Nightly base">
          <input
            type="number"
            value={
              nightly
            }
            min="0"
            onChange={(
              event,
            ) =>
              setNightly(
                Number(
                  event
                    .target
                    .value,
                ),
              )
            }
          />
        </Field>
        <Field label="Guest">
          <select
            value={
              returning
                ? "returning"
                : "new"
            }
            onChange={(
              event,
            ) =>
              setReturning(
                event
                  .target
                  .value ===
                  "returning",
              )
            }
          >
            <option value="returning">
              Returning
            </option>
            <option value="new">
              New
            </option>
          </select>
        </Field>
        <Field label="Arrival">
          <input
            type="date"
            value={
              arrival
            }
            onChange={(
              event,
            ) =>
              setArrival(
                event
                  .target
                  .value,
              )
            }
          />
        </Field>
        <Field label="Departure">
          <input
            type="date"
            value={
              departure
            }
            onChange={(
              event,
            ) =>
              setDeparture(
                event
                  .target
                  .value,
              )
            }
          />
        </Field>
      </div>
      <div className="quote-breakdown">
        <div>
          <span>
            Base
          </span>
          <strong>
            {money(
              quote.baseAmount,
            )}
          </strong>
        </div>
        {quote.adjustments.map(
          (item) => (
            <div
              key={
                item.ruleId
              }
            >
              <span>
                {
                  item.label
                }
              </span>
              <strong>
                {item.amount >=
                0
                  ? "+"
                  : ""}
                {money(
                  item.amount,
                )}
              </strong>
            </div>
          ),
        )}
        <div>
          <span>
            Tax
          </span>
          <strong>
            {money(
              quote.tax,
            )}
          </strong>
        </div>
        <div className="quote-breakdown__total">
          <span>
            Total
          </span>
          <strong>
            {money(
              quote.total,
            )}
          </strong>
        </div>
      </div>
    </div>
  );
}

function UtilitiesWorkspace() {
  const [meters] =
    useState<
      UtilityMeter[]
    >([
      {
        id: "meter_a02_e",
        slipId:
          "slip_a02",
        utility:
          "electric",
        serial:
          "DEMO-E-A02",
        unit: "kWh",
        multiplier: 10,
        active: true,
        installedAt:
          "2025-03-10",
        lastServiceAt:
          "2026-03-12",
      },
      {
        id: "meter_a02_w",
        slipId:
          "slip_a02",
        utility: "water",
        serial:
          "DEMO-W-A02",
        unit: "gallon",
        multiplier: 1,
        active: true,
        installedAt:
          "2025-03-10",
      },
    ]);
  const [
    readings,
    setReadings,
  ] = useState<
    MeterReading[]
  >([
    {
      id: "read_e_previous",
      meterId:
        "meter_a02_e",
      slipId: "slip_a02",
      utility:
        "electric",
      readAt:
        "2026-11-28T08:00:00Z",
      reading: 1042.2,
      source: "manual",
      technicianId:
        "staff_morgan",
      note: "Clear display.",
    },
    {
      id: "read_e_current",
      meterId:
        "meter_a02_e",
      slipId: "slip_a02",
      utility:
        "electric",
      readAt:
        "2026-11-29T08:00:00Z",
      reading: 1048.7,
      source: "manual",
      technicianId:
        "staff_morgan",
      note: "",
    },
    {
      id: "read_w_previous",
      meterId:
        "meter_a02_w",
      slipId: "slip_a02",
      utility: "water",
      readAt:
        "2026-11-28T08:00:00Z",
      reading: 8820,
      source: "manual",
      technicianId:
        "staff_morgan",
      note: "",
    },
    {
      id: "read_w_current",
      meterId:
        "meter_a02_w",
      slipId: "slip_a02",
      utility: "water",
      readAt:
        "2026-11-29T08:00:00Z",
      reading: 8958,
      source: "manual",
      technicianId:
        "staff_morgan",
      note: "",
    },
  ]);
  const [
    meterId,
    setMeterId,
  ] = useState(
    meters[0].id,
  );
  const [
    value,
    setValue,
  ] = useState(1049);
  const [
    error,
    setError,
  ] = useState("");
  const usage =
    meters.map(
      (meter) => {
        const meterReadings =
          readings
            .filter(
              (
                reading,
              ) =>
                reading.meterId ===
                meter.id,
            )
            .sort(
              (a, b) =>
                a.readAt.localeCompare(
                  b.readAt,
                ),
            );
        const previous =
          meterReadings.at(
            -2,
          );
        const current =
          meterReadings.at(
            -1,
          );
        return {
          meter,
          previous,
          current,
          consumption:
            previous &&
            current
              ? meterConsumption(
                  previous,
                  current,
                  meter,
                )
              : 0,
        };
      },
    );
  const save = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    const meter =
      meters.find(
        (item) =>
          item.id ===
          meterId,
      );
    const previous =
      readings
        .filter(
          (item) =>
            item.meterId ===
            meterId,
        )
        .sort((a, b) =>
          b.readAt.localeCompare(
            a.readAt,
          ),
        )[0];
    if (
      !meter ||
      !previous
    )
      return;
    const candidate: MeterReading =
      {
        id: `read_local_${readings.length + 1}`,
        meterId,
        slipId:
          meter.slipId,
        utility:
          meter.utility,
        readAt: new Date(
          Date.parse(
            previous.readAt,
          ) + 86_400_000,
        ).toISOString(),
        reading: value,
        source: "manual",
        note: "",
      };
    try {
      meterConsumption(
        previous,
        candidate,
        meter,
      );
      setReadings(
        (items) => [
          ...items,
          candidate,
        ],
      );
      setError("");
    } catch (reason) {
      setError(
        reason instanceof
          Error
          ? reason.message
          : "Reading is invalid.",
      );
    }
  };
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Daily readings"
        title="Utility consumption"
      >
        <div className="utility-grid">
          {usage.map(
            (item) => (
              <article
                key={
                  item
                    .meter
                    .id
                }
                className="utility-card"
              >
                <Badge tone="blue">
                  {
                    item
                      .meter
                      .utility
                  }
                </Badge>
                <h3>
                  {
                    item
                      .meter
                      .serial
                  }
                </h3>
                <strong>
                  {item.consumption.toLocaleString()}{" "}
                  {
                    item
                      .meter
                      .unit
                  }
                </strong>
                <span>
                  {
                    item
                      .previous
                      ?.reading
                  }{" "}
                  →{" "}
                  {
                    item
                      .current
                      ?.reading
                  }
                </span>
              </article>
            ),
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Validated entry"
        title="Record meter reading"
      >
        <form
          className="compact-form"
          onSubmit={save}
        >
          <Field label="Meter">
            <select
              value={
                meterId
              }
              onChange={(
                event,
              ) => {
                setMeterId(
                  event
                    .target
                    .value,
                );
                const latest =
                  readings
                    .filter(
                      (
                        item,
                      ) =>
                        item.meterId ===
                        event
                          .target
                          .value,
                    )
                    .sort(
                      (
                        a,
                        b,
                      ) =>
                        b.readAt.localeCompare(
                          a.readAt,
                        ),
                    )[0];
                setValue(
                  latest?.reading ??
                    0,
                );
              }}
            >
              {meters.map(
                (
                  meter,
                ) => (
                  <option
                    key={
                      meter.id
                    }
                    value={
                      meter.id
                    }
                  >
                    {
                      meter.serial
                    }{" "}
                    ·{" "}
                    {
                      meter.utility
                    }
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Reading">
            <input
              type="number"
              step="0.1"
              value={
                value
              }
              onChange={(
                event,
              ) =>
                setValue(
                  Number(
                    event
                      .target
                      .value,
                  ),
                )
              }
            />
          </Field>
          {error && (
            <Notice tone="error">
              {error}
            </Notice>
          )}
          <button className="button button--primary">
            Save reading
          </button>
        </form>
      </WorkspaceCard>
    </div>
  );
}

function ContractsWorkspace() {
  const [
    contract,
    setContract,
  ] =
    useState<SeasonalContract>(
      {
        id: "draft_contract",
        customerId:
          "cus_elm",
        boatId:
          "boat_aster",
        slipId:
          "slip_a02",
        season: "annual",
        startDate:
          "2027-01-01",
        endDate:
          "2027-12-31",
        billingCycle:
          "monthly",
        baseRate: 8400,
        utilityPlan:
          "metered",
        deposit: 1000,
        state: "draft",
        renewalNoticeDate:
          "2027-10-01",
      },
    );
  const issues =
    validateSeasonalContract(
      contract,
    );
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Agreement builder"
        title="Seasonal contract validation"
      >
        <div className="form-grid">
          <Field label="Season">
            <select
              value={
                contract.season
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    season:
                      event
                        .target
                        .value as SeasonalContract["season"],
                  },
                )
              }
            >
              {[
                "summer",
                "winter",
                "annual",
              ].map(
                (
                  item,
                ) => (
                  <option
                    key={
                      item
                    }
                  >
                    {
                      item
                    }
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Billing">
            <select
              value={
                contract.billingCycle
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    billingCycle:
                      event
                        .target
                        .value as SeasonalContract["billingCycle"],
                  },
                )
              }
            >
              {[
                "upfront",
                "monthly",
                "quarterly",
              ].map(
                (
                  item,
                ) => (
                  <option
                    key={
                      item
                    }
                  >
                    {
                      item
                    }
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Start">
            <input
              type="date"
              value={
                contract.startDate
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    startDate:
                      event
                        .target
                        .value,
                  },
                )
              }
            />
          </Field>
          <Field label="End">
            <input
              type="date"
              value={
                contract.endDate
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    endDate:
                      event
                        .target
                        .value,
                  },
                )
              }
            />
          </Field>
          <Field label="Base rate">
            <input
              type="number"
              value={
                contract.baseRate
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    baseRate:
                      Number(
                        event
                          .target
                          .value,
                      ),
                  },
                )
              }
            />
          </Field>
          <Field label="Deposit">
            <input
              type="number"
              value={
                contract.deposit
              }
              onChange={(
                event,
              ) =>
                setContract(
                  {
                    ...contract,
                    deposit:
                      Number(
                        event
                          .target
                          .value,
                      ),
                  },
                )
              }
            />
          </Field>
        </div>
        <Issues
          issues={issues}
        />
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Lifecycle"
        title="Contract controls"
      >
        <dl className="detail-list">
          <div>
            <dt>
              Agreement
              state
            </dt>
            <dd>
              <Badge>
                {
                  contract.state
                }
              </Badge>
            </dd>
          </div>
          <div>
            <dt>
              Utility
              billing
            </dt>
            <dd>
              {
                contract.utilityPlan
              }
            </dd>
          </div>
          <div>
            <dt>Term</dt>
            <dd>
              {
                contract.startDate
              }{" "}
              →{" "}
              {
                contract.endDate
              }
            </dd>
          </div>
          <div>
            <dt>
              Renewal
              notice
            </dt>
            <dd>
              {
                contract.renewalNoticeDate
              }
            </dd>
          </div>
          <div>
            <dt>
              Contract
              value
            </dt>
            <dd>
              {money(
                contract.baseRate,
              )}
            </dd>
          </div>
        </dl>
        <Notice>
          Draft
          validation is
          local.
          Production
          signing would
          use immutable
          versions and
          verified
          electronic
          signatures.
        </Notice>
      </WorkspaceCard>
    </div>
  );
}

function YardWorkspace() {
  const [
    movements,
    setMovements,
  ] = useState(
    initialMovements,
  );
  const [
    candidate,
    setCandidate,
  ] =
    useState<YardMovement>(
      {
        ...initialMovements[0],
        id: "draft_move",
        scheduledStart:
          "2026-12-02T11:00:00Z",
        scheduledEnd:
          "2026-12-02T12:00:00Z",
      },
    );
  const issues =
    yardMovementIssues(
      candidate,
      movements,
      equipment,
    );
  const schedule = [
    ...movements,
    candidate,
  ].sort((a, b) =>
    a.scheduledStart.localeCompare(
      b.scheduledStart,
    ),
  );
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    if (!issues.length) {
      setMovements(
        (items) => [
          ...items,
          {
            ...candidate,
            id: `move_local_${items.length + 1}`,
          },
        ],
      );
      setCandidate(
        (item) => ({
          ...item,
          scheduledStart:
            item.scheduledEnd,
          scheduledEnd:
            new Date(
              Date.parse(
                item.scheduledEnd,
              ) +
                3_600_000,
            ).toISOString(),
        }),
      );
    }
  };
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Equipment lane"
        title="Launch & haul schedule"
      >
        <div className="yard-schedule">
          {schedule.map(
            (item) => (
              <article
                key={
                  item.id
                }
                className={
                  item.id ===
                  "draft_move"
                    ? "yard-item yard-item--draft"
                    : "yard-item"
                }
              >
                <time>
                  {new Date(
                    item.scheduledStart,
                  ).toLocaleTimeString(
                    [],
                    {
                      hour: "2-digit",
                      minute:
                        "2-digit",
                    },
                  )}
                </time>
                <div>
                  <strong>
                    {
                      item.kind
                    }{" "}
                    ·{" "}
                    {item.boatId.replace(
                      "boat_",
                      "",
                    )}
                  </strong>
                  <span>
                    {
                      equipment.find(
                        (
                          machine,
                        ) =>
                          machine.id ===
                          item.equipmentId,
                      )
                        ?.name
                    }{" "}
                    ·{" "}
                    {
                      item.origin
                    }{" "}
                    →{" "}
                    {
                      item.destination
                    }
                  </span>
                </div>
                <Badge
                  tone={statusTone(
                    item.status,
                  )}
                >
                  {item.id ===
                  "draft_move"
                    ? "draft"
                    : item.status}
                </Badge>
              </article>
            ),
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Schedule movement"
        title="Conflict-aware request"
      >
        <form
          className="compact-form"
          onSubmit={
            submit
          }
        >
          <Field label="Equipment">
            <select
              value={
                candidate.equipmentId
              }
              onChange={(
                event,
              ) =>
                setCandidate(
                  {
                    ...candidate,
                    equipmentId:
                      event
                        .target
                        .value,
                  },
                )
              }
            >
              {equipment.map(
                (
                  item,
                ) => (
                  <option
                    value={
                      item.id
                    }
                    key={
                      item.id
                    }
                  >
                    {
                      item.name
                    }
                  </option>
                ),
              )}
            </select>
          </Field>
          <div className="form-grid">
            <Field label="Start">
              <input
                type="datetime-local"
                value={candidate.scheduledStart.slice(
                  0,
                  16,
                )}
                onChange={(
                  event,
                ) =>
                  setCandidate(
                    {
                      ...candidate,
                      scheduledStart: `${event.target.value}:00Z`,
                    },
                  )
                }
              />
            </Field>
            <Field label="End">
              <input
                type="datetime-local"
                value={candidate.scheduledEnd.slice(
                  0,
                  16,
                )}
                onChange={(
                  event,
                ) =>
                  setCandidate(
                    {
                      ...candidate,
                      scheduledEnd: `${event.target.value}:00Z`,
                    },
                  )
                }
              />
            </Field>
          </div>
          <Issues
            issues={
              issues
            }
          />
          <button
            className="button button--primary"
            disabled={Boolean(
              issues.length,
            )}
          >
            Add to
            schedule
          </button>
        </form>
      </WorkspaceCard>
    </div>
  );
}

function ComplianceWorkspace() {
  const { data } =
    useStore();
  const documents =
    data.boats
      .flatMap(
        (
          boat,
          index,
        ) => [
          {
            id: `doc_ins_${index}`,
            boat,
            kind: "Insurance",
            expiresAt: [
              "2026-12-09",
              "2027-04-20",
              "2026-11-20",
              "2027-01-08",
            ][index],
          },
          {
            id: `doc_reg_${index}`,
            boat,
            kind: "Registration",
            expiresAt: [
              "2027-03-01",
              "2026-12-18",
              "2027-07-14",
              "2026-11-28",
            ][index],
          },
        ],
      )
      .map(
        (document) => ({
          ...document,
          status:
            documentStatus(
              document.expiresAt,
              now,
            ),
        }),
      );
  return (
    <WorkspaceCard
      eyebrow="Expiry workflow"
      title="Vessel documents"
    >
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>
                Boat
              </th>
              <th>
                Document
              </th>
              <th>
                Expires
              </th>
              <th>
                Status
              </th>
              <th>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {documents
              .sort(
                (a, b) =>
                  a.expiresAt.localeCompare(
                    b.expiresAt,
                  ),
              )
              .map(
                (
                  document,
                ) => (
                  <tr
                    key={
                      document.id
                    }
                  >
                    <td>
                      <strong>
                        {
                          document
                            .boat
                            .name
                        }
                      </strong>
                      <span>
                        {
                          document
                            .boat
                            .registration
                        }
                      </span>
                    </td>
                    <td>
                      {
                        document.kind
                      }
                    </td>
                    <td>
                      {
                        document.expiresAt
                      }
                    </td>
                    <td>
                      <Badge
                        tone={
                          document.status ===
                          "expired"
                            ? "bad"
                            : document.status ===
                                "expiring"
                              ? "warn"
                              : "good"
                        }
                      >
                        {
                          document.status
                        }
                      </Badge>
                    </td>
                    <td>
                      <button className="table-action">
                        Request
                        update
                      </button>
                    </td>
                  </tr>
                ),
              )}
          </tbody>
        </table>
      </div>
    </WorkspaceCard>
  );
}

function ServiceWorkspace() {
  const [
    estimate,
    setEstimate,
  ] =
    useState<RepairEstimate>(
      {
        id: "estimate_demo",
        workOrderId:
          "wo_201",
        revision: 2,
        lines: [
          {
            id: "line_labor",
            kind: "labor",
            description:
              "Diagnostic and replacement labor",
            quantity: 3,
            unitPrice: 125,
            taxable: false,
          },
          {
            id: "line_part",
            kind: "part",
            description:
              "Automatic bilge pump",
            quantity: 1,
            unitPrice: 168,
            taxable: true,
          },
          {
            id: "line_fee",
            kind: "fee",
            description:
              "Environmental shop fee",
            quantity: 1,
            unitPrice: 18,
            taxable: true,
          },
        ],
        taxRate: 0.0725,
        approval:
          "pending",
        sentAt: now,
        expiresAt:
          "2026-12-15",
        customerNote:
          "Estimate includes testing under shore and battery power.",
        internalNote:
          "Confirm float switch clearance.",
      },
    );
  const updateQuantity =
    (
      id: string,
      quantity: number,
    ) =>
      setEstimate(
        (current) => ({
          ...current,
          revision:
            current.revision +
            1,
          approval:
            "pending",
          lines:
            current.lines.map(
              (line) =>
                line.id ===
                id
                  ? {
                      ...line,
                      quantity,
                    }
                  : line,
            ),
        }),
      );
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow={`Estimate revision ${estimate.revision}`}
        title="Repair estimate & approval"
      >
        <div className="estimate-lines">
          {estimate.lines.map(
            (line) => (
              <div
                key={
                  line.id
                }
              >
                <div>
                  <strong>
                    {
                      line.description
                    }
                  </strong>
                  <span>
                    {
                      line.kind
                    }{" "}
                    ·{" "}
                    {line.taxable
                      ? "taxable"
                      : "non-taxable"}
                  </span>
                </div>
                <input
                  aria-label={`Quantity for ${line.description}`}
                  type="number"
                  min="0"
                  step="0.25"
                  value={
                    line.quantity
                  }
                  onChange={(
                    event,
                  ) =>
                    updateQuantity(
                      line.id,
                      Number(
                        event
                          .target
                          .value,
                      ),
                    )
                  }
                />
                <span>
                  ×{" "}
                  {money(
                    line.unitPrice,
                  )}
                </span>
                <strong>
                  {money(
                    line.quantity *
                      line.unitPrice,
                  )}
                </strong>
              </div>
            ),
          )}
        </div>
        <div className="estimate-total">
          <span>
            Estimate
            total
          </span>
          <strong>
            {money(
              estimateTotal(
                estimate,
              ),
            )}
          </strong>
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Customer authorization"
        title="Approval status"
      >
        <Badge
          tone={
            estimate.approval ===
            "approved"
              ? "good"
              : "warn"
          }
        >
          {
            estimate.approval
          }
        </Badge>
        <p className="card-copy">
          {
            estimate.customerNote
          }
        </p>
        <dl className="detail-list">
          <div>
            <dt>Sent</dt>
            <dd>
              {new Date(
                estimate.sentAt ??
                  now,
              ).toLocaleString()}
            </dd>
          </div>
          <div>
            <dt>
              Expires
            </dt>
            <dd>
              {
                estimate.expiresAt
              }
            </dd>
          </div>
          <div>
            <dt>
              Revision
            </dt>
            <dd>
              {
                estimate.revision
              }
            </dd>
          </div>
        </dl>
        <div className="button-row">
          <button
            className="button button--primary"
            onClick={() =>
              setEstimate(
                {
                  ...estimate,
                  approval:
                    "approved",
                  approvedAt:
                    now,
                },
              )
            }
          >
            Approve demo
          </button>
          <button
            className="button button--ghost"
            onClick={() =>
              setEstimate(
                {
                  ...estimate,
                  approval:
                    "declined",
                },
              )
            }
          >
            Decline
          </button>
        </div>
      </WorkspaceCard>
    </div>
  );
}

function InventoryWorkspace() {
  const [
    parts,
    setParts,
  ] = useState(
    initialParts,
  );
  const [
    selected,
    setSelected,
  ] = useState(
    parts[0].id,
  );
  const [
    quantity,
    setQuantity,
  ] = useState(1);
  const suggestions =
    reorderSuggestions(
      parts,
    );
  const consume = () => {
    const movement: InventoryMovement =
      {
        id: `movement_${Date.now()}`,
        partId: selected,
        kind: "consume",
        quantity,
        occurredAt: now,
        workOrderId:
          "wo_201",
        reason:
          "Issued to active work order",
      };
    setParts((items) =>
      items.map(
        (part) =>
          part.id ===
          selected
            ? applyInventoryMovement(
                part,
                movement,
              )
            : part,
      ),
    );
  };
  const order: PurchaseOrder =
    {
      id: "po_preview",
      number: "PO-DRAFT",
      vendorId:
        "vendor_coastal",
      orderedAt:
        now.slice(0, 10),
      status: "draft",
      lines:
        suggestions.map(
          (
            suggestion,
            index,
          ) => {
            const part =
              parts.find(
                (item) =>
                  item.id ===
                  suggestion.partId,
              )!;
            return {
              id: `po_line_${index}`,
              partId:
                part.id,
              description:
                part.name,
              quantity:
                suggestion.quantity,
              unitCost:
                part.unitCost,
              receivedQuantity: 0,
              taxRate: 0.0725,
            };
          },
        ),
      shipping:
        suggestions.length
          ? 18
          : 0,
      note: "Auto-generated reorder draft",
    };
  return (
    <div className="advanced-grid advanced-grid--full">
      <WorkspaceCard
        eyebrow="Stock ledger"
        title="Parts inventory"
      >
        <div className="inventory-grid">
          {parts.map(
            (part) => (
              <article
                key={
                  part.id
                }
                className="inventory-card"
              >
                <div>
                  <span>
                    {
                      part.sku
                    }
                  </span>
                  <h3>
                    {
                      part.name
                    }
                  </h3>
                  <small>
                    {
                      part.category
                    }{" "}
                    · bin{" "}
                    {
                      part.location
                    }
                  </small>
                </div>
                <div className="stock-ring">
                  <strong>
                    {availableQuantity(
                      part,
                    )}
                  </strong>
                  <span>
                    available
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>
                      On
                      hand
                    </dt>
                    <dd>
                      {
                        part.quantityOnHand
                      }
                    </dd>
                  </div>
                  <div>
                    <dt>
                      Committed
                    </dt>
                    <dd>
                      {
                        part.quantityCommitted
                      }
                    </dd>
                  </div>
                  <div>
                    <dt>
                      Reorder
                      at
                    </dt>
                    <dd>
                      {
                        part.reorderPoint
                      }
                    </dd>
                  </div>
                  <div>
                    <dt>
                      Retail
                    </dt>
                    <dd>
                      {money(
                        part.retailPrice,
                      )}
                    </dd>
                  </div>
                </dl>
                {availableQuantity(
                  part,
                ) <=
                  part.reorderPoint && (
                  <Badge tone="warn">
                    reorder
                  </Badge>
                )}
              </article>
            ),
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Issue stock"
        title="Work-order consumption"
      >
        <div className="compact-form">
          <Field label="Part">
            <select
              value={
                selected
              }
              onChange={(
                event,
              ) =>
                setSelected(
                  event
                    .target
                    .value,
                )
              }
            >
              {parts.map(
                (
                  part,
                ) => (
                  <option
                    value={
                      part.id
                    }
                    key={
                      part.id
                    }
                  >
                    {
                      part.name
                    }{" "}
                    ·{" "}
                    {availableQuantity(
                      part,
                    )}{" "}
                    available
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Quantity">
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={
                quantity
              }
              onChange={(
                event,
              ) =>
                setQuantity(
                  Number(
                    event
                      .target
                      .value,
                  ),
                )
              }
            />
          </Field>
          <button
            className="button button--primary"
            onClick={
              consume
            }
          >
            Issue to
            WO-201
          </button>
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Purchasing"
        title="Suggested purchase order"
      >
        <div className="stack">
          {suggestions.map(
            (item) => (
              <div
                className="work-mini"
                key={
                  item.partId
                }
              >
                <div>
                  <strong>
                    {
                      parts.find(
                        (
                          part,
                        ) =>
                          part.id ===
                          item.partId,
                      )
                        ?.name
                    }
                  </strong>
                  <span>
                    {
                      item.reason
                    }
                  </span>
                </div>
                <strong>
                  ×{" "}
                  {
                    item.quantity
                  }
                </strong>
              </div>
            ),
          )}
        </div>
        {!suggestions.length && (
          <EmptyState title="Stock is healthy">
            No item is at
            its reorder
            threshold.
          </EmptyState>
        )}
        <div className="estimate-total">
          <span>
            Draft PO
            total
          </span>
          <strong>
            {money(
              purchaseOrderTotal(
                order,
              ),
            )}
          </strong>
        </div>
      </WorkspaceCard>
    </div>
  );
}

function FuelWorkspace() {
  const [
    delivery,
    setDelivery,
  ] =
    useState<FuelDelivery>(
      {
        id: "delivery_draft",
        tankId:
          "tank_diesel",
        vendorId:
          "vendor_fuel",
        deliveredAt: now,
        billOfLading:
          "DEMO-BOL-4821",
        grossGallons: 2000,
        netGallons: 1986,
        unitCost: 3.25,
        taxPerGallon: 0.62,
        startingGauge: 6740,
        endingGauge: 8726,
        acceptedBy:
          "staff_river",
        note: "",
      },
    );
  const selectedTank =
    tanks.find(
      (tank) =>
        tank.id ===
        delivery.tankId,
    ) ?? tanks[0];
  const issues =
    fuelDeliveryIssues(
      delivery,
      selectedTank,
    );
  return (
    <div className="advanced-grid advanced-grid--full">
      <WorkspaceCard
        eyebrow="Daily close"
        title="Tank reconciliation"
      >
        <div className="tank-grid">
          {tanks.map(
            (tank) => {
              const variance =
                fuelVariance(
                  tank,
                );
              return (
                <article
                  className="tank-card"
                  key={
                    tank.id
                  }
                >
                  <div className="tank-gauge">
                    <span
                      style={{
                        height: `${(tank.measuredGallons / tank.capacityGallons) * 100}%`,
                      }}
                    />
                  </div>
                  <div>
                    <Badge
                      tone={
                        variance.outsideTolerance
                          ? "bad"
                          : "good"
                      }
                    >
                      {variance.outsideTolerance
                        ? "investigate"
                        : "balanced"}
                    </Badge>
                    <h3>
                      {
                        tank.name
                      }
                    </h3>
                    <strong>
                      {tank.measuredGallons.toLocaleString()}{" "}
                      gal
                    </strong>
                    <small>
                      Book{" "}
                      {tank.bookGallons.toLocaleString()}{" "}
                      ·
                      variance{" "}
                      {variance.gallons >
                      0
                        ? "+"
                        : ""}
                      {variance.gallons.toFixed(
                        0,
                      )}{" "}
                      (
                      {variance.percent.toFixed(
                        2,
                      )}
                      %)
                    </small>
                  </div>
                </article>
              );
            },
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Delivery control"
        title="Receive fuel"
      >
        <div className="compact-form">
          <Field label="Tank">
            <select
              value={
                delivery.tankId
              }
              onChange={(
                event,
              ) =>
                setDelivery(
                  {
                    ...delivery,
                    tankId:
                      event
                        .target
                        .value,
                  },
                )
              }
            >
              {tanks.map(
                (
                  tank,
                ) => (
                  <option
                    value={
                      tank.id
                    }
                    key={
                      tank.id
                    }
                  >
                    {
                      tank.name
                    }
                  </option>
                ),
              )}
            </select>
          </Field>
          <div className="form-grid">
            <Field label="Net gallons">
              <input
                type="number"
                value={
                  delivery.netGallons
                }
                onChange={(
                  event,
                ) =>
                  setDelivery(
                    {
                      ...delivery,
                      netGallons:
                        Number(
                          event
                            .target
                            .value,
                        ),
                    },
                  )
                }
              />
            </Field>
            <Field label="Gross gallons">
              <input
                type="number"
                value={
                  delivery.grossGallons
                }
                onChange={(
                  event,
                ) =>
                  setDelivery(
                    {
                      ...delivery,
                      grossGallons:
                        Number(
                          event
                            .target
                            .value,
                        ),
                    },
                  )
                }
              />
            </Field>
            <Field label="Starting gauge">
              <input
                type="number"
                value={
                  delivery.startingGauge
                }
                onChange={(
                  event,
                ) =>
                  setDelivery(
                    {
                      ...delivery,
                      startingGauge:
                        Number(
                          event
                            .target
                            .value,
                        ),
                    },
                  )
                }
              />
            </Field>
            <Field label="Ending gauge">
              <input
                type="number"
                value={
                  delivery.endingGauge
                }
                onChange={(
                  event,
                ) =>
                  setDelivery(
                    {
                      ...delivery,
                      endingGauge:
                        Number(
                          event
                            .target
                            .value,
                        ),
                    },
                  )
                }
              />
            </Field>
          </div>
          <Issues
            issues={
              issues
            }
          />
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Street price"
        title="Price composition"
      >
        <div className="price-list">
          {fuelPrices.map(
            (price) => (
              <div
                key={
                  price.id
                }
              >
                <div>
                  <strong>
                    {
                      price.fuelType
                    }
                  </strong>
                  <span>
                    Cost{" "}
                    {money(
                      price.costPerGallon,
                    )}{" "}
                    +
                    margin{" "}
                    {money(
                      price.marginPerGallon,
                    )}{" "}
                    +
                    taxes
                  </span>
                </div>
                <output>
                  {money(
                    retailFuelPrice(
                      price,
                    ),
                  )}
                  <small>
                    /gal
                  </small>
                </output>
              </div>
            ),
          )}
        </div>
      </WorkspaceCard>
    </div>
  );
}

function FinanceWorkspace() {
  const { data } =
    useStore();
  const [transaction] =
    useState<PosTransaction>(
      {
        id: "pos_demo",
        number:
          "POS-DEMO-1042",
        customerId:
          "cus_elm",
        boatId:
          "boat_aster",
        openedAt: now,
        cashierId:
          "staff_river",
        lines: [
          {
            id: "pos_line_1",
            kind: "part",
            description:
              "Dock line ½″ × 25′",
            quantity: 2,
            unitPrice: 34.5,
            taxRate: 0.0725,
          },
          {
            id: "pos_line_2",
            kind: "fee",
            description:
              "Pump-out service",
            quantity: 1,
            unitPrice: 18,
            taxRate: 0,
          },
        ],
        tenders: [],
        status: "open",
      },
    );
  const aging =
    data.invoices
      .map(
        (invoice) => ({
          invoice,
          balance:
            invoice.lines.reduce(
              (
                sum,
                line,
              ) =>
                sum +
                line.quantity *
                  line.unitPrice *
                  (line.taxable
                    ? 1 +
                      invoice.taxRate
                    : 1),
              0,
            ) -
            data.payments
              .filter(
                (
                  payment,
                ) =>
                  payment.invoiceId ===
                  invoice.id,
              )
              .reduce(
                (
                  sum,
                  payment,
                ) =>
                  sum +
                  payment.amount,
                0,
              ),
        }),
      )
      .map((item) => ({
        ...item,
        bucket:
          agingBucket(
            item.invoice
              .dueAt,
            item.balance,
            now.slice(
              0,
              10,
            ),
          ),
      }));
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Receivables"
        title="Invoice aging"
      >
        <div className="aging-grid">
          {[
            "current",
            "1-30",
            "31-60",
            "61-90",
            "90+",
          ].map(
            (bucket) => {
              const items =
                aging.filter(
                  (
                    item,
                  ) =>
                    item.bucket ===
                    bucket,
                );
              return (
                <div
                  key={
                    bucket
                  }
                >
                  <span>
                    {bucket ===
                    "current"
                      ? "Current"
                      : `${bucket} days`}
                  </span>
                  <strong>
                    {money(
                      items.reduce(
                        (
                          sum,
                          item,
                        ) =>
                          sum +
                          item.balance,
                        0,
                      ),
                    )}
                  </strong>
                  <small>
                    {
                      items.length
                    }{" "}
                    invoice
                    {items.length ===
                    1
                      ? ""
                      : "s"}
                  </small>
                </div>
              );
            },
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Point of sale"
        title={
          transaction.number
        }
      >
        <div className="invoice-lines">
          {transaction.lines.map(
            (line) => (
              <div
                key={
                  line.id
                }
              >
                <span>
                  {
                    line.description
                  }
                  <small>
                    {
                      line.quantity
                    }{" "}
                    ×{" "}
                    {money(
                      line.unitPrice,
                    )}
                  </small>
                </span>
                <strong>
                  {money(
                    line.quantity *
                      line.unitPrice *
                      (1 +
                        line.taxRate),
                  )}
                </strong>
              </div>
            ),
          )}
        </div>
        <div className="estimate-total">
          <span>
            Amount due
          </span>
          <strong>
            {money(
              posTotal(
                transaction,
              ),
            )}
          </strong>
        </div>
        <button className="button button--primary">
          Take demo
          payment
        </button>
      </WorkspaceCard>
    </div>
  );
}

function SafetyWorkspace() {
  const [
    incidents,
    setIncidents,
  ] = useState<
    Incident[]
  >([]);
  const [
    draft,
    setDraft,
  ] = useState<Incident>(
    {
      id: "incident_draft",
      occurredAt: now,
      reportedAt: now,
      location:
        "Fuel dock",
      severity: "medium",
      category:
        "property",
      peopleInvolved: [],
      vesselIds: [],
      description: "",
      immediateAction:
        "",
      followUp: "",
      status: "open",
      reportable: false,
      attachments: [],
    },
  );
  const issues =
    incidentIssues(
      draft,
    );
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    if (!issues.length) {
      setIncidents(
        (items) => [
          {
            ...draft,
            id: `incident_local_${items.length + 1}`,
          },
          ...items,
        ],
      );
      setDraft({
        ...draft,
        description: "",
        immediateAction:
          "",
        followUp: "",
      });
    }
  };
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Structured report"
        title="Record incident"
      >
        <form
          className="compact-form"
          onSubmit={
            submit
          }
        >
          <div className="form-grid">
            <Field label="Location">
              <input
                value={
                  draft.location
                }
                onChange={(
                  event,
                ) =>
                  setDraft(
                    {
                      ...draft,
                      location:
                        event
                          .target
                          .value,
                    },
                  )
                }
              />
            </Field>
            <Field label="Severity">
              <select
                value={
                  draft.severity
                }
                onChange={(
                  event,
                ) =>
                  setDraft(
                    {
                      ...draft,
                      severity:
                        event
                          .target
                          .value as Incident["severity"],
                    },
                  )
                }
              >
                {[
                  "low",
                  "medium",
                  "high",
                  "critical",
                ].map(
                  (
                    item,
                  ) => (
                    <option
                      key={
                        item
                      }
                    >
                      {
                        item
                      }
                    </option>
                  ),
                )}
              </select>
            </Field>
          </div>
          <Field label="Factual description">
            <textarea
              rows={4}
              value={
                draft.description
              }
              onChange={(
                event,
              ) =>
                setDraft(
                  {
                    ...draft,
                    description:
                      event
                        .target
                        .value,
                  },
                )
              }
            />
          </Field>
          <Field label="Immediate action">
            <textarea
              rows={3}
              value={
                draft.immediateAction
              }
              onChange={(
                event,
              ) =>
                setDraft(
                  {
                    ...draft,
                    immediateAction:
                      event
                        .target
                        .value,
                  },
                )
              }
            />
          </Field>
          <Issues
            issues={
              issues
            }
          />
          <button
            className="button button--primary"
            disabled={Boolean(
              issues.length,
            )}
          >
            Save incident
          </button>
        </form>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Open follow-up"
        title="Incident log"
      >
        {incidents.length ? (
          <div className="stack">
            {incidents.map(
              (
                incident,
              ) => (
                <article
                  className="incident-row"
                  key={
                    incident.id
                  }
                >
                  <Badge
                    tone={
                      incident.severity ===
                        "critical" ||
                      incident.severity ===
                        "high"
                        ? "bad"
                        : "warn"
                    }
                  >
                    {
                      incident.severity
                    }
                  </Badge>
                  <div>
                    <strong>
                      {
                        incident.location
                      }
                    </strong>
                    <span>
                      {
                        incident.description
                      }
                    </span>
                  </div>
                </article>
              ),
            )}
          </div>
        ) : (
          <EmptyState title="No local incidents">
            Validated
            reports
            created in
            this demo
            session
            appear here.
          </EmptyState>
        )}
      </WorkspaceCard>
    </div>
  );
}

function StaffWorkspace() {
  const [role, setRole] =
    useState<Role>(
      "harbor-master",
    );
  const policy =
    rolePolicies.find(
      (item) =>
        item.role ===
        role,
    )!;
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Today"
        title="Staff shifts"
      >
        <div className="shift-list">
          {shifts.map(
            (shift) => (
              <article
                key={
                  shift.id
                }
              >
                <time>
                  {new Date(
                    shift.start,
                  ).toLocaleTimeString(
                    [],
                    {
                      hour: "2-digit",
                      minute:
                        "2-digit",
                    },
                  )}
                  –
                  {new Date(
                    shift.end,
                  ).toLocaleTimeString(
                    [],
                    {
                      hour: "2-digit",
                      minute:
                        "2-digit",
                    },
                  )}
                </time>
                <div>
                  <strong>
                    {shift.staffId.replace(
                      "staff_",
                      "",
                    )}
                  </strong>
                  <span>
                    {
                      shift.station
                    }{" "}
                    ·{" "}
                    {
                      shift.note
                    }
                  </span>
                </div>
                <strong>
                  {shiftPaidHours(
                    shift,
                  ).toFixed(
                    1,
                  )}{" "}
                  hr
                </strong>
                <Badge
                  tone={statusTone(
                    shift.status,
                  )}
                >
                  {
                    shift.status
                  }
                </Badge>
              </article>
            ),
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Local demo permissions"
        title="Role policy"
      >
        <Field label="Preview role">
          <select
            value={role}
            onChange={(
              event,
            ) =>
              setRole(
                event
                  .target
                  .value as Role,
              )
            }
          >
            {rolePolicies.map(
              (item) => (
                <option
                  key={
                    item.role
                  }
                >
                  {
                    item.role
                  }
                </option>
              ),
            )}
          </select>
        </Field>
        <p className="card-copy">
          {
            policy.description
          }
        </p>
        <div className="permission-grid">
          {(
            [
              "customer.read",
              "customer.write",
              "reservation.write",
              "service.write",
              "fuel.write",
              "billing.write",
              "safety.write",
              "settings.write",
              "audit.read",
            ] as const
          ).map(
            (
              permission,
            ) => (
              <div
                key={
                  permission
                }
              >
                <span>
                  {
                    permission
                  }
                </span>
                <Badge
                  tone={
                    can(
                      role,
                      permission,
                    )
                      ? "good"
                      : "neutral"
                  }
                >
                  {can(
                    role,
                    permission,
                  )
                    ? "allowed"
                    : "denied"}
                </Badge>
              </div>
            ),
          )}
        </div>
        <Notice>
          This role model
          demonstrates UI
          policy only. It
          is not
          authentication
          or a security
          boundary.
        </Notice>
      </WorkspaceCard>
    </div>
  );
}

function AccessWorkspace() {
  const [
    selected,
    setSelected,
  ] = useState(
    credentials[0],
  );
  const issues =
    credentialIssues(
      selected,
    );
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Credential register"
        title="Keys, cards & fobs"
      >
        <div className="credential-list">
          {credentials.map(
            (
              credential,
            ) => (
              <button
                key={
                  credential.id
                }
                className={
                  selected.id ===
                  credential.id
                    ? "credential-row credential-row--selected"
                    : "credential-row"
                }
                onClick={() =>
                  setSelected(
                    credential,
                  )
                }
              >
                <span className="credential-icon">
                  {credential.kind ===
                  "key"
                    ? "⌁"
                    : credential.kind ===
                        "fob"
                      ? "◉"
                      : "▣"}
                </span>
                <div>
                  <strong>
                    {
                      credential.identifier
                    }
                  </strong>
                  <span>
                    {
                      credential.kind
                    }{" "}
                    ·{" "}
                    {credential.accessZones.join(
                      ", ",
                    )}
                  </span>
                </div>
                <Badge
                  tone={
                    credential.status ===
                    "issued"
                      ? "blue"
                      : credential.status ===
                          "lost"
                        ? "bad"
                        : "neutral"
                  }
                >
                  {
                    credential.status
                  }
                </Badge>
              </button>
            ),
          )}
        </div>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Selected credential"
        title={
          selected.identifier
        }
      >
        <dl className="detail-list">
          <div>
            <dt>Kind</dt>
            <dd>
              {
                selected.kind
              }
            </dd>
          </div>
          <div>
            <dt>
              Assignee
            </dt>
            <dd>
              {selected.customerId ??
                selected.staffId ??
                "Unassigned"}
            </dd>
          </div>
          <div>
            <dt>
              Issued
            </dt>
            <dd>
              {
                selected.issuedAt
              }
            </dd>
          </div>
          <div>
            <dt>
              Expires
            </dt>
            <dd>
              {selected.expiresAt ??
                "No expiry"}
            </dd>
          </div>
          <div>
            <dt>
              Deposit
            </dt>
            <dd>
              {money(
                selected.deposit,
              )}
            </dd>
          </div>
          <div>
            <dt>
              Zones
            </dt>
            <dd>
              {selected.accessZones.join(
                ", ",
              )}
            </dd>
          </div>
        </dl>
        <Issues
          issues={issues}
        />
      </WorkspaceCard>
    </div>
  );
}

function DataWorkspace() {
  const { data } =
    useStore();
  const [csv, setCsv] =
    useState(
      "name,email\nDemo Guest,demo.guest@example.invalid",
    );
  const [
    parseMessage,
    setParseMessage,
  ] = useState("");
  const report: ReportDefinition =
    {
      id: "report_customer",
      name: "Customer directory",
      category:
        "customer",
      columns: [
        {
          key: "name",
          label:
            "Customer",
          format: "text",
        },
        {
          key: "email",
          label: "Email",
          format: "text",
        },
      ],
      filters: [],
      sort: [
        {
          key: "name",
          direction:
            "asc",
        },
      ],
      accessRoles: [
        "administrator",
        "harbor-master",
      ],
    };
  const rows = runReport(
    data.customers as unknown as Record<
      string,
      unknown
    >[],
    report,
  );
  const backupData = {
    customers:
      data.customers,
    boats: data.boats,
    slips: data.slips,
    exportedFor:
      "local-demo",
  };
  const backup: BackupEnvelope<
    typeof backupData
  > = {
    schemaVersion: 1,
    exportedAt: now,
    applicationVersion:
      "1.0.0",
    checksum:
      stableChecksum(
        backupData,
      ),
    recordCounts: {
      customers:
        data.customers
          .length,
      boats:
        data.boats
          .length,
      slips:
        data.slips
          .length,
    },
    data: backupData,
  };
  const parse = () => {
    try {
      const rows =
        parseCsv(csv);
      setParseMessage(
        `${Math.max(0, rows.length - 1)} data row(s), ${rows[0]?.length ?? 0} column(s), valid CSV structure.`,
      );
    } catch (reason) {
      setParseMessage(
        reason instanceof
          Error
          ? reason.message
          : "CSV could not be parsed.",
      );
    }
  };
  return (
    <div className="advanced-grid">
      <WorkspaceCard
        eyebrow="Configurable export"
        title="Customer report"
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {report.columns.map(
                  (
                    column,
                  ) => (
                    <th
                      key={
                        column.key
                      }
                    >
                      {
                        column.label
                      }
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(
                (
                  row,
                ) => (
                  <tr
                    key={String(
                      row.id,
                    )}
                  >
                    {report.columns.map(
                      (
                        column,
                      ) => (
                        <td
                          key={
                            column.key
                          }
                        >
                          {String(
                            row[
                              column
                                .key
                            ] ??
                              "",
                          )}
                        </td>
                      ),
                    )}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
        <button
          className="button button--ghost"
          onClick={() =>
            setCsv(
              toCsv(
                rows,
                report.columns.map(
                  (
                    column,
                  ) =>
                    column.key,
                ),
              ),
            )
          }
        >
          Preview CSV
          export
        </button>
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Dry-run import"
        title="CSV validation"
      >
        <Field label="CSV content">
          <textarea
            rows={9}
            value={csv}
            onChange={(
              event,
            ) =>
              setCsv(
                event
                  .target
                  .value,
              )
            }
          />
        </Field>
        <button
          className="button button--primary"
          onClick={parse}
        >
          Validate
          structure
        </button>
        {parseMessage && (
          <Notice
            tone={
              parseMessage.includes(
                "valid",
              )
                ? "success"
                : "error"
            }
          >
            {
              parseMessage
            }
          </Notice>
        )}
      </WorkspaceCard>
      <WorkspaceCard
        eyebrow="Local continuity"
        title="Backup integrity"
      >
        <dl className="detail-list">
          <div>
            <dt>
              Schema
            </dt>
            <dd>
              {
                backup.schemaVersion
              }
            </dd>
          </div>
          <div>
            <dt>
              Exported
            </dt>
            <dd>
              {
                backup.exportedAt
              }
            </dd>
          </div>
          <div>
            <dt>
              Checksum
            </dt>
            <dd>
              <code>
                {
                  backup.checksum
                }
              </code>
            </dd>
          </div>
          <div>
            <dt>
              Records
            </dt>
            <dd>
              {Object.values(
                backup.recordCounts,
              ).reduce(
                (
                  sum,
                  count,
                ) =>
                  sum +
                  count,
                0,
              )}
            </dd>
          </div>
        </dl>
        <Issues
          issues={validateBackup(
            backup,
            1,
          )}
        />
        <button
          className="button button--ghost"
          onClick={() =>
            setCsv(
              JSON.stringify(
                backup,
                null,
                2,
              ),
            )
          }
        >
          Preview backup
          JSON
        </button>
      </WorkspaceCard>
    </div>
  );
}

export function AdvancedOperationsPage() {
  const [
    workspace,
    setWorkspace,
  ] =
    useState<Workspace>(
      "planning",
    );
  const active =
    workspaces.find(
      (item) =>
        item.id ===
        workspace,
    )!;
  return (
    <>
      <PageHeader
        eyebrow="Operations control"
        title="Marina workspace"
        description="Deep operational tools for planning, compliance, yard, service, inventory, fuel, safety, staff, access, and data continuity."
      />
      <div className="workspace-layout">
        <nav
          className="workspace-nav"
          aria-label="Operations workspaces"
        >
          {workspaces.map(
            (item) => (
              <button
                key={
                  item.id
                }
                className={
                  item.id ===
                  workspace
                    ? "workspace-nav__item workspace-nav__item--active"
                    : "workspace-nav__item"
                }
                onClick={() =>
                  setWorkspace(
                    item.id,
                  )
                }
                aria-current={
                  item.id ===
                  workspace
                    ? "page"
                    : undefined
                }
              >
                <strong>
                  {
                    item.label
                  }
                </strong>
                <span>
                  {
                    item.description
                  }
                </span>
              </button>
            ),
          )}
        </nav>
        <section className="workspace-content">
          <header className="workspace-content__header">
            <div>
              <span className="eyebrow">
                Active
                workspace
              </span>
              <h2>
                {
                  active.label
                }
              </h2>
              <p>
                {
                  active.description
                }
              </p>
            </div>
          </header>
          {workspace ===
            "planning" && (
            <PlanningWorkspace />
          )}
          {workspace ===
            "utilities" && (
            <UtilitiesWorkspace />
          )}
          {workspace ===
            "contracts" && (
            <ContractsWorkspace />
          )}
          {workspace ===
            "yard" && (
            <YardWorkspace />
          )}
          {workspace ===
            "compliance" && (
            <ComplianceWorkspace />
          )}
          {workspace ===
            "service" && (
            <ServiceWorkspace />
          )}
          {workspace ===
            "inventory" && (
            <InventoryWorkspace />
          )}
          {workspace ===
            "fuel" && (
            <FuelWorkspace />
          )}
          {workspace ===
            "finance" && (
            <FinanceWorkspace />
          )}
          {workspace ===
            "safety" && (
            <SafetyWorkspace />
          )}
          {workspace ===
            "staff" && (
            <StaffWorkspace />
          )}
          {workspace ===
            "access" && (
            <AccessWorkspace />
          )}
          {workspace ===
            "data" && (
            <DataWorkspace />
          )}
        </section>
      </div>
    </>
  );
}
