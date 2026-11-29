import {
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  dateOnly,
  fuelSaleTotal,
  invoiceBalance,
  money,
  occupancyForDate,
  type SlipStatus,
} from "../domain";
import { useStore } from "../store";
import {
  Badge,
  EmptyState,
  Metric,
  PageHeader,
  Skeleton,
  statusTone,
} from "../ui";

const today = dateOnly(
  new Date(),
);

export function DashboardPage() {
  const { data, busy } =
    useStore();
  const occupancy =
    occupancyForDate(
      data,
      today,
    );
  const openOrders =
    data.workOrders.filter(
      (order) =>
        order.status !==
        "complete",
    ).length;
  const receivables =
    data.invoices.reduce(
      (sum, invoice) =>
        sum +
        invoiceBalance(
          invoice,
          data.payments,
        ),
      0,
    );
  const upcoming = [
    ...data.reservations,
  ]
    .filter(
      (reservation) =>
        reservation.endDate >=
          today &&
        reservation.status !==
          "cancelled",
    )
    .sort((a, b) =>
      a.startDate.localeCompare(
        b.startDate,
      ),
    )
    .slice(0, 5);

  if (busy)
    return (
      <>
        <PageHeader
          eyebrow="Command center"
          title="Good morning, harbor team"
          description="Preparing the latest marina activity."
        />
        <Skeleton
          rows={7}
        />
      </>
    );

  return (
    <>
      <PageHeader
        eyebrow="Command center"
        title="Good morning, harbor team"
        description="A clear view of today’s occupancy, arrivals, service work, and receivables."
        actions={
          <Link
            className="button button--primary"
            to="/reservations?new=1"
          >
            New
            reservation
          </Link>
        }
      />
      <section
        className="metric-grid"
        aria-label="Key marina metrics"
      >
        <Metric
          label="Occupancy today"
          value={`${Math.round(occupancy * 100)}%`}
          detail={`${data.slips.filter((slip) => slip.status !== "maintenance").length} serviceable slips`}
          tone="blue"
        />
        <Metric
          label="Arrivals ahead"
          value={String(
            upcoming.filter(
              (item) =>
                item.startDate >=
                today,
            ).length,
          )}
          detail="Confirmed and active stays"
          tone="mint"
        />
        <Metric
          label="Open work orders"
          value={String(
            openOrders,
          )}
          detail={`${data.workOrders.filter((item) => item.priority === "high" || item.priority === "urgent").length} need attention`}
          tone="gold"
        />
        <Metric
          label="Receivables"
          value={money(
            receivables,
          )}
          detail={`${data.invoices.filter((item) => item.status === "overdue").length} overdue invoices`}
          tone="coral"
        />
      </section>
      <div className="dashboard-grid">
        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Schedule
              </span>
              <h2>
                Arrivals
                &
                departures
              </h2>
            </div>
            <Link to="/reservations">
              View all
            </Link>
          </div>
          {upcoming.length ===
          0 ? (
            <EmptyState title="No upcoming stays">
              Create a
              reservation
              to begin
              the harbor
              schedule.
            </EmptyState>
          ) : (
            <div className="list">
              {upcoming.map(
                (
                  reservation,
                ) => {
                  const boat =
                    data.boats.find(
                      (
                        item,
                      ) =>
                        item.id ===
                        reservation.boatId,
                    );
                  const slip =
                    data.slips.find(
                      (
                        item,
                      ) =>
                        item.id ===
                        reservation.slipId,
                    );
                  return (
                    <article
                      className="list-row"
                      key={
                        reservation.id
                      }
                    >
                      <div className="date-tile">
                        <strong>
                          {new Date(
                            `${reservation.startDate}T12:00:00`,
                          ).getDate()}
                        </strong>
                        <span>
                          {new Date(
                            `${reservation.startDate}T12:00:00`,
                          ).toLocaleString(
                            "en",
                            {
                              month:
                                "short",
                            },
                          )}
                        </span>
                      </div>
                      <div className="list-row__main">
                        <strong>
                          {boat?.name ??
                            "Unknown boat"}
                        </strong>
                        <span>
                          Dock{" "}
                          {
                            slip?.dock
                          }{" "}
                          ·
                          Slip{" "}
                          {
                            slip?.number
                          }{" "}
                          ·{" "}
                          {
                            reservation.startDate
                          }{" "}
                          →{" "}
                          {
                            reservation.endDate
                          }
                        </span>
                      </div>
                      <Badge
                        tone={statusTone(
                          reservation.status,
                        )}
                      >
                        {
                          reservation.status
                        }
                      </Badge>
                    </article>
                  );
                },
              )}
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Service
                lane
              </span>
              <h2>
                Work
                queue
              </h2>
            </div>
            <Link to="/service">
              Open board
            </Link>
          </div>
          <div className="stack">
            {data.workOrders
              .filter(
                (item) =>
                  item.status !==
                  "complete",
              )
              .slice(
                0,
                4,
              )
              .map(
                (
                  order,
                ) => (
                  <article
                    className="work-mini"
                    key={
                      order.id
                    }
                  >
                    <div>
                      <strong>
                        {
                          order.title
                        }
                      </strong>
                      <span>
                        {
                          data.boats.find(
                            (
                              item,
                            ) =>
                              item.id ===
                              order.boatId,
                          )
                            ?.name
                        }
                      </span>
                    </div>
                    <Badge
                      tone={statusTone(
                        order.priority,
                      )}
                    >
                      {
                        order.priority
                      }
                    </Badge>
                  </article>
                ),
              )}
          </div>
        </section>
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Fuel dock
              </span>
              <h2>
                Recent
                sales
              </h2>
            </div>
            <Link to="/fuel">
              Record sale
            </Link>
          </div>
          <div className="stack">
            {data.fuelSales
              .slice(
                0,
                3,
              )
              .map(
                (
                  sale,
                ) => (
                  <article
                    className="work-mini"
                    key={
                      sale.id
                    }
                  >
                    <div>
                      <strong>
                        {sale.gallons.toFixed(
                          1,
                        )}{" "}
                        gal
                        ·{" "}
                        {
                          sale.fuelType
                        }
                      </strong>
                      <span>
                        {new Date(
                          sale.soldAt,
                        ).toLocaleString()}
                      </span>
                    </div>
                    <strong>
                      {money(
                        fuelSaleTotal(
                          sale,
                        ),
                      )}
                    </strong>
                  </article>
                ),
              )}
          </div>
        </section>
      </div>
    </>
  );
}

export function SlipsPage() {
  const {
    data,
    updateSlipStatus,
  } = useStore();
  const [dock, setDock] =
    useState("all");
  const [
    status,
    setStatus,
  ] = useState("all");
  const docks = [
    ...new Set(
      data.slips.map(
        (slip) =>
          slip.dock,
      ),
    ),
  ].sort();
  const filtered =
    data.slips.filter(
      (slip) =>
        (dock ===
          "all" ||
          slip.dock ===
            dock) &&
        (status ===
          "all" ||
          slip.status ===
            status),
    );
  const grouped = docks
    .map((dockName) => ({
      dock: dockName,
      slips:
        filtered.filter(
          (slip) =>
            slip.dock ===
            dockName,
        ),
    }))
    .filter(
      (group) =>
        group.slips
          .length,
    );
  return (
    <>
      <PageHeader
        eyebrow="Berth inventory"
        title="Slips"
        description="Dimension-aware slip inventory with operational status and daily pricing."
      />
      <div className="toolbar">
        <label>
          Dock
          <select
            value={dock}
            onChange={(
              event,
            ) =>
              setDock(
                event
                  .target
                  .value,
              )
            }
          >
            <option value="all">
              All docks
            </option>
            {docks.map(
              (item) => (
                <option
                  key={
                    item
                  }
                >
                  {item}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          Status
          <select
            value={
              status
            }
            onChange={(
              event,
            ) =>
              setStatus(
                event
                  .target
                  .value,
              )
            }
          >
            <option value="all">
              All
              statuses
            </option>
            {[
              "available",
              "occupied",
              "reserved",
              "maintenance",
            ].map(
              (item) => (
                <option
                  key={
                    item
                  }
                >
                  {item}
                </option>
              ),
            )}
          </select>
        </label>
        <span className="toolbar__count">
          {
            filtered.length
          }{" "}
          of{" "}
          {
            data.slips
              .length
          }{" "}
          slips
        </span>
      </div>
      {grouped.length ===
      0 ? (
        <EmptyState title="No slips match">
          Try broadening
          the dock or
          status filters.
        </EmptyState>
      ) : (
        grouped.map(
          (group) => (
            <section
              className="dock-section"
              key={
                group.dock
              }
            >
              <div className="dock-section__title">
                <h2>
                  Dock{" "}
                  {
                    group.dock
                  }
                </h2>
                <span>
                  {
                    group
                      .slips
                      .length
                  }{" "}
                  slips
                </span>
              </div>
              <div className="slip-grid">
                {group.slips.map(
                  (
                    slip,
                  ) => (
                    <article
                      className={`slip-card slip-card--${slip.status}`}
                      key={
                        slip.id
                      }
                    >
                      <header>
                        <div>
                          <span>
                            Dock{" "}
                            {
                              slip.dock
                            }
                          </span>
                          <strong>
                            {
                              slip.number
                            }
                          </strong>
                        </div>
                        <Badge
                          tone={statusTone(
                            slip.status,
                          )}
                        >
                          {
                            slip.status
                          }
                        </Badge>
                      </header>
                      <dl>
                        <div>
                          <dt>
                            Length
                          </dt>
                          <dd>
                            {
                              slip.lengthFt
                            }{" "}
                            ft
                          </dd>
                        </div>
                        <div>
                          <dt>
                            Beam
                          </dt>
                          <dd>
                            {
                              slip.maxBeamFt
                            }{" "}
                            ft
                          </dd>
                        </div>
                        <div>
                          <dt>
                            Draft
                          </dt>
                          <dd>
                            {
                              slip.maxDraftFt
                            }{" "}
                            ft
                          </dd>
                        </div>
                        <div>
                          <dt>
                            Power
                          </dt>
                          <dd>
                            {
                              slip.shorePower
                            }
                          </dd>
                        </div>
                      </dl>
                      <footer>
                        <strong>
                          {money(
                            slip.nightlyRate,
                          )}
                          <small>
                            /night
                          </small>
                        </strong>
                        <select
                          aria-label={`Status for Dock ${slip.dock} Slip ${slip.number}`}
                          value={
                            slip.status
                          }
                          onChange={(
                            event,
                          ) =>
                            updateSlipStatus(
                              slip.id,
                              event
                                .target
                                .value as SlipStatus,
                            )
                          }
                        >
                          {[
                            "available",
                            "occupied",
                            "reserved",
                            "maintenance",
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
                      </footer>
                    </article>
                  ),
                )}
              </div>
            </section>
          ),
        )
      )}
    </>
  );
}

export function CustomersPage() {
  const { data } =
    useStore();
  const [
    query,
    setQuery,
  ] = useState("");
  const rows = useMemo(
    () =>
      data.customers.filter(
        (customer) => {
          const boats =
            data.boats.filter(
              (boat) =>
                boat.customerId ===
                customer.id,
            );
          return `${customer.name} ${customer.email} ${boats.map((boat) => boat.name).join(" ")}`
            .toLowerCase()
            .includes(
              query.toLowerCase(),
            );
        },
      ),
    [data, query],
  );
  return (
    <>
      <PageHeader
        eyebrow="Customer directory"
        title="Boats & customers"
        description="Fictional demo contacts paired with vessel dimensions and ownership records."
      />
      <div className="toolbar">
        <label className="search-field">
          Search
          <input
            type="search"
            value={query}
            onChange={(
              event,
            ) =>
              setQuery(
                event
                  .target
                  .value,
              )
            }
            placeholder="Name, email, or boat…"
          />
        </label>
        <span className="toolbar__count">
          {rows.length}{" "}
          customers
        </span>
      </div>
      {rows.length ===
      0 ? (
        <EmptyState title="No customers found">
          Try a different
          name, email, or
          vessel.
        </EmptyState>
      ) : (
        <div className="customer-grid">
          {rows.map(
            (
              customer,
            ) => {
              const boats =
                data.boats.filter(
                  (
                    boat,
                  ) =>
                    boat.customerId ===
                    customer.id,
                );
              return (
                <article
                  className="customer-card"
                  key={
                    customer.id
                  }
                >
                  <header>
                    <div
                      className="avatar"
                      aria-hidden="true"
                    >
                      {customer.name
                        .split(
                          " ",
                        )
                        .map(
                          (
                            part,
                          ) =>
                            part[0],
                        )
                        .join(
                          "",
                        )}
                    </div>
                    <div>
                      <h2>
                        {
                          customer.name
                        }
                      </h2>
                      <a
                        href={`mailto:${customer.email}`}
                      >
                        {
                          customer.email
                        }
                      </a>
                      <span>
                        {
                          customer.phone
                        }
                      </span>
                    </div>
                  </header>
                  {customer.notes && (
                    <p className="customer-card__note">
                      {
                        customer.notes
                      }
                    </p>
                  )}
                  <div className="boat-list">
                    {boats.map(
                      (
                        boat,
                      ) => (
                        <div
                          key={
                            boat.id
                          }
                        >
                          <div>
                            <strong>
                              {
                                boat.name
                              }
                            </strong>
                            <span>
                              {
                                boat.year
                              }{" "}
                              {
                                boat.make
                              }{" "}
                              {
                                boat.model
                              }
                            </span>
                          </div>
                          <span>
                            {
                              boat.lengthFt
                            }

                            ′
                            ×{" "}
                            {
                              boat.beamFt
                            }

                            ′
                            ·{" "}
                            {
                              boat.power
                            }
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                </article>
              );
            },
          )}
        </div>
      )}
    </>
  );
}
