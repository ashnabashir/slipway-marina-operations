import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../ui";

interface GuideStep {
  title: string;
  detail: string;
  route?: string;
  caution?: string;
}
interface Guide {
  id: string;
  title: string;
  audience: string;
  summary: string;
  steps: GuideStep[];
}
interface GlossaryEntry {
  term: string;
  definition: string;
}

const guides: Guide[] = [
  {
    id: "morning",
    title:
      "Open the marina",
    audience:
      "Harbor office",
    summary:
      "Review overnight conditions, arrivals, work, fuel, and safety before customer activity begins.",
    steps: [
      {
        title:
          "Review command center",
        detail:
          "Check occupancy, arrivals, departures, overdue invoices, and high-priority repair work.",
        route: "/",
      },
      {
        title:
          "Confirm dock status",
        detail:
          "Walk each dock, update maintenance closures, and verify emergency stations remain accessible.",
        route: "/slips",
      },
      {
        title:
          "Review arrivals",
        detail:
          "Confirm every arriving vessel has a compatible berth and current registration and insurance.",
        route:
          "/reservations",
      },
      {
        title:
          "Check yard movements",
        detail:
          "Confirm travel-lift inspections, operator qualifications, launch checklists, and non-overlapping equipment windows.",
        route:
          "/operations",
      },
      {
        title:
          "Reconcile fuel gauges",
        detail:
          "Compare physical tank measurements to book inventory before the first sale.",
        route:
          "/operations",
        caution:
          "Investigate variance outside the configured tolerance before accepting a delivery.",
      },
      {
        title:
          "Brief staff",
        detail:
          "Review shifts, on-call coverage, safety notices, weather, and high-risk work orders.",
        route:
          "/operations",
      },
    ],
  },
  {
    id: "reservation",
    title:
      "Resolve a reservation conflict",
    audience:
      "Harbor master",
    summary:
      "Protect berth safety while preserving the guest’s intent and an explainable price.",
    steps: [
      {
        title:
          "Verify vessel profile",
        detail:
          "Confirm length, beam, draft, power needs, registration, insurance, and current owner contact.",
        route:
          "/customers",
      },
      {
        title:
          "Review the requested range",
        detail:
          "Departure is exclusive, so a same-day turnover does not conflict if operating time permits.",
      },
      {
        title:
          "Inspect alternate slips",
        detail:
          "Choose only slips that satisfy all dimensions and are not under maintenance or seasonal contract.",
      },
      {
        title:
          "Review nearby dates",
        detail:
          "If no berth fits, compare earlier and later windows while preserving stay length.",
      },
      {
        title:
          "Explain price changes",
        detail:
          "Regenerate the quote and show every rate adjustment, tax, and expiration time.",
      },
      {
        title:
          "Offer waitlist fallback",
        detail:
          "Record flexibility, deposit readiness, and contact preference; never promise an unavailable berth.",
        route:
          "/waitlist",
      },
      {
        title:
          "Record the resolution",
        detail:
          "Save the selected strategy and concise factual reason so the audit history explains the change.",
      },
    ],
  },
  {
    id: "arrival",
    title:
      "Check in a transient vessel",
    audience:
      "Dock staff",
    summary:
      "Move a confirmed stay to checked-in only after operational and compliance checks.",
    steps: [
      {
        title:
          "Identify the vessel",
        detail:
          "Match boat name and registration; do not rely on boat name alone.",
      },
      {
        title:
          "Confirm berth assignment",
        detail:
          "Verify the slip remains serviceable and the vessel still fits known dimensions.",
      },
      {
        title:
          "Review documents",
        detail:
          "Resolve expired insurance or registration according to marina policy before check-in.",
        route:
          "/operations",
      },
      {
        title:
          "Issue access",
        detail:
          "Assign a key, card, fob, or code with only required zones and an explicit expiry.",
        route:
          "/operations",
      },
      {
        title:
          "Record meter baseline",
        detail:
          "Capture utility readings before connection when billing is metered.",
        route:
          "/operations",
      },
      {
        title:
          "Document condition",
        detail:
          "Record pre-existing berth or vessel concerns factually; attach approved evidence in a production system.",
      },
      {
        title:
          "Complete check-in",
        detail:
          "Update status, provide safety information, and confirm departure expectations.",
        route:
          "/reservations",
      },
    ],
  },
  {
    id: "service",
    title:
      "Manage a repair from intake to billing",
    audience:
      "Service manager",
    summary:
      "Keep scope, approval, labor, parts, completion, and billing connected.",
    steps: [
      {
        title:
          "Document the complaint",
        detail:
          "Use observable symptoms and operating conditions, not an unverified diagnosis.",
        route:
          "/service",
      },
      {
        title:
          "Triage priority",
        detail:
          "Reserve urgent priority for immediate safety, environmental, or loss-prevention risk.",
      },
      {
        title:
          "Build an estimate",
        detail:
          "Separate labor, parts, fees, discounts, taxability, customer notes, and internal notes.",
        route:
          "/operations",
      },
      {
        title:
          "Obtain approval",
        detail:
          "Do not begin approval-gated work until the current estimate revision is approved.",
        caution:
          "Changing scope after approval creates a new revision that requires renewed approval.",
      },
      {
        title:
          "Schedule qualified staff",
        detail:
          "Check skills, certifications, shift coverage, and overlapping assignments.",
      },
      {
        title:
          "Track labor accurately",
        detail:
          "Stop active timers, subtract breaks, distinguish billable work, and add factual notes.",
      },
      {
        title:
          "Issue parts",
        detail:
          "Commit and consume inventory against the work order; investigate negative-stock attempts.",
      },
      {
        title:
          "Complete quality checks",
        detail:
          "Finish the checklist and test under relevant conditions before marking work complete.",
      },
      {
        title:
          "Draft the invoice",
        detail:
          "Reconcile approved scope, actual labor, consumed parts, deposits, and credits.",
        route:
          "/billing",
      },
    ],
  },
  {
    id: "fuel-close",
    title:
      "Close the fuel dock",
    audience:
      "Fuel clerk",
    summary:
      "Reconcile sales, gauges, deliveries, prices, tenders, and environmental observations.",
    steps: [
      {
        title:
          "Close open tickets",
        detail:
          "Resolve every open POS transaction or record why it remains open.",
      },
      {
        title:
          "Count tenders",
        detail:
          "Compare cash, card, and account totals to posted sales without storing full card data.",
      },
      {
        title:
          "Read tank gauges",
        detail:
          "Use the approved method and record time, source, and observer.",
      },
      {
        title:
          "Compare book inventory",
        detail:
          "Calculate measured minus book gallons and percentage variance for each tank.",
      },
      {
        title:
          "Investigate variance",
        detail:
          "Check meter totals, delivery documents, temperature correction, data entry, and possible leaks.",
        caution:
          "Escalate suspected release immediately; do not wait for routine close.",
      },
      {
        title:
          "Verify effective prices",
        detail:
          "Confirm cost, margin, taxes, and authorized discounts for the next opening.",
      },
      {
        title:
          "Record environmental check",
        detail:
          "Document sheen, spill-kit readiness, waste, and required agency notification.",
        route:
          "/operations",
      },
    ],
  },
  {
    id: "incident",
    title:
      "Respond to an incident",
    audience:
      "All staff",
    summary:
      "Protect people and the environment first, then create a factual and reviewable record.",
    steps: [
      {
        title:
          "Make the area safe",
        detail:
          "Call emergency services when needed, stop work, isolate energy, and control access.",
      },
      {
        title:
          "Contain environmental harm",
        detail:
          "Deploy approved spill response without creating additional risk.",
      },
      {
        title:
          "Notify leadership",
        detail:
          "Use the escalation policy for severity, injury, fire, release, security, and weather.",
      },
      {
        title:
          "Record objective facts",
        detail:
          "Capture time, place, observed conditions, involved assets, and immediate actions.",
        route:
          "/operations",
      },
      {
        title:
          "Preserve evidence",
        detail:
          "Do not alter records or speculate; production attachments require controlled retention.",
      },
      {
        title:
          "Determine reportability",
        detail:
          "Follow applicable policy and authority guidance; the demo flag is not legal advice.",
      },
      {
        title:
          "Assign follow-up",
        detail:
          "Create corrective actions with owners, due dates, verification, and closure review.",
      },
    ],
  },
  {
    id: "backup",
    title:
      "Export and verify a local backup",
    audience:
      "Administrator",
    summary:
      "Create a portable local snapshot and verify integrity before relying on it.",
    steps: [
      {
        title:
          "Review data scope",
        detail:
          "Confirm the export contains intended operational records and no prohibited real personal data.",
      },
      {
        title:
          "Create the envelope",
        detail:
          "Record schema version, application version, export time, record counts, and checksum.",
        route:
          "/operations",
      },
      {
        title:
          "Store safely",
        detail:
          "Use an approved encrypted location in production; browser downloads are not a backup policy.",
      },
      {
        title:
          "Validate before restore",
        detail:
          "Reject unsupported schemas, malformed dates, and checksum mismatch.",
      },
      {
        title:
          "Dry-run migration",
        detail:
          "Preview accepted, rejected, and warning counts before replacing current data.",
      },
      {
        title:
          "Verify after restore",
        detail:
          "Recalculate counts and critical financial and occupancy totals.",
      },
    ],
  },
];

const glossary: GlossaryEntry[] =
  [
    {
      term: "Arrival",
      definition:
        "The inclusive first calendar date of a reservation.",
    },
    {
      term: "Departure",
      definition:
        "The exclusive end date; another stay may begin that day when operations allow.",
    },
    {
      term: "Beam",
      definition:
        "The vessel’s widest point, checked against the slip’s maximum beam.",
    },
    {
      term: "Draft",
      definition:
        "Depth below the waterline, checked against berth depth limits.",
    },
    {
      term: "Serviceable slip",
      definition:
        "A berth not marked for maintenance; reservation state is evaluated separately.",
    },
    {
      term: "Seasonal contract",
      definition:
        "A longer-term berth agreement with term, billing, utilities, deposit, and renewal notice.",
    },
    {
      term: "Book gallons",
      definition:
        "Expected tank inventory based on prior measurement, deliveries, sales, and adjustments.",
    },
    {
      term: "Measured gallons",
      definition:
        "Physical tank quantity from the approved gauge or measurement process.",
    },
    {
      term: "Committed inventory",
      definition:
        "Stock reserved for work but not yet consumed from on-hand quantity.",
    },
    {
      term: "Estimate revision",
      definition:
        "A versioned repair scope; material changes require renewed approval.",
    },
    {
      term: "Aging bucket",
      definition:
        "Receivable balance grouped by days past due.",
    },
    {
      term: "Audit revision",
      definition:
        "A before/after record of who changed an entity, when, and which fields changed.",
    },
    {
      term: "Dry run",
      definition:
        "Import or restore validation that reports outcomes without applying changes.",
    },
    {
      term: "Optimistic concurrency",
      definition:
        "Rejecting a save when another update changed the record version first.",
    },
    {
      term: "Compensating entry",
      definition:
        "A new financial record that corrects a posted record without erasing history.",
    },
    {
      term: "Local demo role",
      definition:
        "A UI behavior preview only; it is not authentication or authorization.",
    },
  ];

const shortcuts = [
  [
    "Tab",
    "Move to the next interactive control.",
  ],
  [
    "Shift + Tab",
    "Move to the previous interactive control.",
  ],
  [
    "Enter",
    "Activate a focused link or button.",
  ],
  [
    "Space",
    "Activate a focused button or option.",
  ],
  [
    "Escape",
    "Close the active Slipway dialog.",
  ],
  [
    "Arrow keys",
    "Move through native select options and scrollable content.",
  ],
];

export function HelpPage() {
  const [
    selected,
    setSelected,
  ] = useState(
    guides[0].id,
  );
  const [
    completed,
    setCompleted,
  ] = useState<
    Record<
      string,
      boolean
    >
  >({});
  const [
    query,
    setQuery,
  ] = useState("");
  const guide =
    guides.find(
      (item) =>
        item.id ===
        selected,
    ) ?? guides[0];
  const filteredGlossary =
    glossary.filter(
      (item) =>
        `${item.term} ${item.definition}`
          .toLowerCase()
          .includes(
            query.toLowerCase(),
          ),
    );
  const completion =
    guide.steps.length
      ? guide.steps.filter(
          (_, index) =>
            completed[
              `${guide.id}-${index}`
            ],
        ).length /
        guide.steps
          .length
      : 0;
  return (
    <>
      <PageHeader
        eyebrow="Guidance center"
        title="Help & onboarding"
        description="Task-based operating guidance, accessibility controls, terminology, and honest boundaries for the local demonstration."
      />
      <div className="help-layout">
        <nav
          className="guide-nav"
          aria-label="Operating guides"
        >
          <span className="eyebrow">
            Operating
            guides
          </span>
          {guides.map(
            (item) => (
              <button
                key={
                  item.id
                }
                className={
                  item.id ===
                  guide.id
                    ? "guide-nav__item guide-nav__item--active"
                    : "guide-nav__item"
                }
                onClick={() =>
                  setSelected(
                    item.id,
                  )
                }
              >
                <strong>
                  {
                    item.title
                  }
                </strong>
                <span>
                  {
                    item.audience
                  }
                </span>
              </button>
            ),
          )}
        </nav>
        <section className="guide-content">
          <header className="guide-content__header">
            <div>
              <span className="eyebrow">
                {
                  guide.audience
                }
              </span>
              <h2>
                {
                  guide.title
                }
              </h2>
              <p>
                {
                  guide.summary
                }
              </p>
            </div>
            <div
              className="guide-progress"
              aria-label={`${Math.round(completion * 100)} percent complete`}
            >
              <strong>
                {Math.round(
                  completion *
                    100,
                )}
                %
              </strong>
              <span>
                session
                progress
              </span>
            </div>
          </header>
          <div className="progress">
            <span
              style={{
                width: `${completion * 100}%`,
              }}
            />
          </div>
          <ol className="guide-steps">
            {guide.steps.map(
              (
                step,
                index,
              ) => {
                const key = `${guide.id}-${index}`;
                return (
                  <li
                    key={
                      key
                    }
                    className={
                      completed[
                        key
                      ]
                        ? "guide-step guide-step--done"
                        : "guide-step"
                    }
                  >
                    <label>
                      <input
                        type="checkbox"
                        checked={Boolean(
                          completed[
                            key
                          ],
                        )}
                        onChange={(
                          event,
                        ) =>
                          setCompleted(
                            (
                              current,
                            ) => ({
                              ...current,
                              [key]:
                                event
                                  .target
                                  .checked,
                            }),
                          )
                        }
                      />
                      <span className="guide-step__number">
                        {index +
                          1}
                      </span>
                      <span className="guide-step__body">
                        <strong>
                          {
                            step.title
                          }
                        </strong>
                        <span>
                          {
                            step.detail
                          }
                        </span>
                        {step.caution && (
                          <em>
                            {
                              step.caution
                            }
                          </em>
                        )}
                        {step.route && (
                          <Link
                            to={
                              step.route
                            }
                          >
                            Open
                            related
                            workspace
                            →
                          </Link>
                        )}
                      </span>
                    </label>
                  </li>
                );
              },
            )}
          </ol>
        </section>
      </div>
      <div className="help-reference">
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Keyboard
                access
              </span>
              <h2>
                Navigation
                reference
              </h2>
            </div>
          </div>
          <div className="shortcut-list">
            {shortcuts.map(
              ([
                keys,
                detail,
              ]) => (
                <div
                  key={
                    keys
                  }
                >
                  <kbd>
                    {
                      keys
                    }
                  </kbd>
                  <span>
                    {
                      detail
                    }
                  </span>
                </div>
              ),
            )}
          </div>
          <p className="card-copy">
            Slipway uses
            native form
            controls,
            visible
            focus,
            semantic
            headings, a
            skip link,
            text status
            labels,
            Escape-close
            dialogs, and
            reduced-motion
            support.
            Dense tables
            and timelines
            scroll
            horizontally
            rather than
            hiding
            columns.
          </p>
        </section>
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Marina
                language
              </span>
              <h2>
                Glossary
              </h2>
            </div>
            <label className="search-field">
              Search
              <input
                type="search"
                value={
                  query
                }
                onChange={(
                  event,
                ) =>
                  setQuery(
                    event
                      .target
                      .value,
                  )
                }
                placeholder="Find a term…"
              />
            </label>
          </div>
          <dl className="glossary">
            {filteredGlossary.map(
              (
                entry,
              ) => (
                <div
                  key={
                    entry.term
                  }
                >
                  <dt>
                    {
                      entry.term
                    }
                  </dt>
                  <dd>
                    {
                      entry.definition
                    }
                  </dd>
                </div>
              ),
            )}
          </dl>
        </section>
        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Important
                boundary
              </span>
              <h2>
                What this
                demonstration
                does not
                do
              </h2>
            </div>
          </div>
          <div className="boundary-grid">
            <p>
              No
              authentication,
              verified
              identity,
              or
              server-enforced
              authorization.
            </p>
            <p>
              No payment
              processor
              or
              collection
              of raw
              payment-card
              details.
            </p>
            <p>
              No
              multi-user
              locking,
              atomic
              database
              constraints,
              or
              cross-device
              synchronization.
            </p>
            <p>
              No
              compliant
              document
              storage,
              electronic
              signature,
              or legal
              retention
              policy.
            </p>
            <p>
              No tax,
              environmental,
              employment,
              insurance,
              or maritime
              legal
              advice.
            </p>
            <p>
              No durable
              backup
              until
              exported
              data is
              stored and
              tested
              under an
              approved
              policy.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
