import {
  useState,
  type FormEvent,
} from "react";
import {
  fuelSaleTotal,
  money,
  type WorkStatus,
} from "../domain";
import { useStore } from "../store";
import {
  Badge,
  Field,
  Modal,
  Notice,
  PageHeader,
  statusTone,
} from "../ui";

const columns: WorkStatus[] =
  [
    "new",
    "scheduled",
    "in-progress",
    "waiting-parts",
    "complete",
  ];

export function ServicePage() {
  const {
    data,
    updateWorkOrder,
  } = useStore();
  return (
    <>
      <PageHeader
        eyebrow="Repair operations"
        title="Service board"
        description="Move repair work through a visible, accountable shop workflow."
      />
      <div className="kanban">
        {columns.map(
          (column) => {
            const orders =
              data.workOrders.filter(
                (
                  order,
                ) =>
                  order.status ===
                  column,
              );
            return (
              <section
                className="kanban__column"
                key={
                  column
                }
              >
                <header>
                  <div>
                    <span
                      className={`status-dot status-dot--${column}`}
                    />
                    <h2>
                      {
                        column
                      }
                    </h2>
                  </div>
                  <span>
                    {
                      orders.length
                    }
                  </span>
                </header>
                <div className="kanban__cards">
                  {orders.map(
                    (
                      order,
                    ) => {
                      const boat =
                        data.boats.find(
                          (
                            item,
                          ) =>
                            item.id ===
                            order.boatId,
                        );
                      return (
                        <article
                          className="order-card"
                          key={
                            order.id
                          }
                        >
                          <div className="order-card__top">
                            <Badge
                              tone={statusTone(
                                order.priority,
                              )}
                            >
                              {
                                order.priority
                              }
                            </Badge>
                            <span>
                              {order.id.toUpperCase()}
                            </span>
                          </div>
                          <h3>
                            {
                              order.title
                            }
                          </h3>
                          <p>
                            {
                              order.description
                            }
                          </p>
                          <div className="order-card__boat">
                            <span aria-hidden="true">
                              ◒
                            </span>
                            <div>
                              <strong>
                                {
                                  boat?.name
                                }
                              </strong>
                              <small>
                                {
                                  boat?.make
                                }{" "}
                                {
                                  boat?.model
                                }
                              </small>
                            </div>
                          </div>
                          <dl>
                            <div>
                              <dt>
                                Due
                              </dt>
                              <dd>
                                {
                                  order.dueDate
                                }
                              </dd>
                            </div>
                            <div>
                              <dt>
                                Labor
                              </dt>
                              <dd>
                                {
                                  order.laborHours
                                }

                                /
                                {
                                  order.estimateHours
                                }{" "}
                                hr
                              </dd>
                            </div>
                            <div>
                              <dt>
                                Parts
                              </dt>
                              <dd>
                                {money(
                                  order.partsTotal,
                                )}
                              </dd>
                            </div>
                          </dl>
                          <footer>
                            <span>
                              {
                                order.assignedTo
                              }
                            </span>
                            <select
                              aria-label={`Move ${order.title}`}
                              value={
                                order.status
                              }
                              onChange={(
                                event,
                              ) =>
                                updateWorkOrder(
                                  order.id,
                                  {
                                    status:
                                      event
                                        .target
                                        .value as WorkStatus,
                                  },
                                )
                              }
                            >
                              {columns.map(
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
                      );
                    },
                  )}
                  {!orders.length && (
                    <div className="kanban__empty">
                      No
                      work
                      here
                    </div>
                  )}
                </div>
              </section>
            );
          },
        )}
      </div>
    </>
  );
}

function FuelForm({
  onClose,
}: {
  onClose: () => void;
}) {
  const {
    data,
    addFuelSale,
  } = useStore();
  const [
    boatId,
    setBoatId,
  ] = useState(
    data.boats[0]?.id ??
      "",
  );
  const [
    fuelType,
    setFuelType,
  ] = useState<
    "gasoline" | "diesel"
  >("diesel");
  const [
    gallons,
    setGallons,
  ] = useState("0");
  const [
    price,
    setPrice,
  ] = useState("4.89");
  const [pump, setPump] =
    useState("D-1");
  const [
    paymentMethod,
    setPayment,
  ] = useState<
    | "cash"
    | "card"
    | "account"
  >("card");
  const [
    error,
    setError,
  ] = useState("");
  const boat =
    data.boats.find(
      (item) =>
        item.id ===
        boatId,
    );
  const total =
    Number(gallons) *
    Number(price);
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    try {
      addFuelSale({
        boatId,
        customerId:
          boat?.customerId,
        fuelType,
        gallons: Number(
          gallons,
        ),
        pricePerGallon:
          Number(price),
        pump,
        paymentMethod,
      });
      onClose();
    } catch (reason) {
      setError(
        reason instanceof
          Error
          ? reason.message
          : "Could not record sale.",
      );
    }
  };
  return (
    <Modal
      title="Record fuel sale"
      onClose={onClose}
    >
      <form
        className="form"
        onSubmit={submit}
      >
        {error && (
          <Notice tone="error">
            {error}
          </Notice>
        )}
        <div className="form-grid">
          <Field label="Boat">
            <select
              value={
                boatId
              }
              onChange={(
                event,
              ) =>
                setBoatId(
                  event
                    .target
                    .value,
                )
              }
            >
              {data.boats.map(
                (
                  item,
                ) => (
                  <option
                    key={
                      item.id
                    }
                    value={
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
          <Field label="Fuel">
            <select
              value={
                fuelType
              }
              onChange={(
                event,
              ) => {
                const next =
                  event
                    .target
                    .value as typeof fuelType;
                setFuelType(
                  next,
                );
                setPump(
                  next ===
                    "diesel"
                    ? "D-1"
                    : "G-1",
                );
              }}
            >
              {[
                "diesel",
                "gasoline",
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
          <Field label="Gallons">
            <input
              type="number"
              min="0.1"
              max="5000"
              step="0.1"
              value={
                gallons
              }
              onChange={(
                event,
              ) =>
                setGallons(
                  event
                    .target
                    .value,
                )
              }
              required
            />
          </Field>
          <Field label="Price / gallon">
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={
                price
              }
              onChange={(
                event,
              ) =>
                setPrice(
                  event
                    .target
                    .value,
                )
              }
              required
            />
          </Field>
          <Field label="Pump">
            <input
              value={
                pump
              }
              onChange={(
                event,
              ) =>
                setPump(
                  event
                    .target
                    .value,
                )
              }
              required
            />
          </Field>
          <Field label="Payment">
            <select
              value={
                paymentMethod
              }
              onChange={(
                event,
              ) =>
                setPayment(
                  event
                    .target
                    .value as typeof paymentMethod,
                )
              }
            >
              {[
                "card",
                "cash",
                "account",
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
        <div className="sale-total">
          <span>
            Sale total
          </span>
          <strong>
            {money(
              Number.isFinite(
                total,
              )
                ? total
                : 0,
            )}
          </strong>
        </div>
        <div className="form__actions">
          <button
            type="button"
            className="button button--ghost"
            onClick={
              onClose
            }
          >
            Cancel
          </button>
          <button className="button button--primary">
            Record sale
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function FuelPage() {
  const { data } =
    useStore();
  const [open, setOpen] =
    useState(false);
  const sales = [
    ...data.fuelSales,
  ].sort((a, b) =>
    b.soldAt.localeCompare(
      a.soldAt,
    ),
  );
  const gallons =
    sales.reduce(
      (sum, sale) =>
        sum +
        sale.gallons,
      0,
    );
  const revenue =
    sales.reduce(
      (sum, sale) =>
        sum +
        fuelSaleTotal(
          sale,
        ),
      0,
    );
  return (
    <>
      <PageHeader
        eyebrow="Fuel dock"
        title="Fuel sales"
        description="Capture metered sales by vessel, product, pump, and tender."
        actions={
          <button
            className="button button--primary"
            onClick={() =>
              setOpen(
                true,
              )
            }
          >
            Record sale
          </button>
        }
      />
      <section className="fuel-summary">
        <div>
          <span>
            Total volume
          </span>
          <strong>
            {gallons.toFixed(
              1,
            )}{" "}
            gal
          </strong>
        </div>
        <div>
          <span>
            Gross sales
          </span>
          <strong>
            {money(
              revenue,
            )}
          </strong>
        </div>
        <div>
          <span>
            Average
            ticket
          </span>
          <strong>
            {money(
              sales.length
                ? revenue /
                    sales.length
                : 0,
            )}
          </strong>
        </div>
      </section>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>
                Date
              </th>
              <th>
                Boat
              </th>
              <th>
                Fuel /
                pump
              </th>
              <th>
                Volume
              </th>
              <th>
                Payment
              </th>
              <th>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {sales.map(
              (sale) => (
                <tr
                  key={
                    sale.id
                  }
                >
                  <td>
                    {new Date(
                      sale.soldAt,
                    ).toLocaleString()}
                  </td>
                  <td>
                    <strong>
                      {data.boats.find(
                        (
                          item,
                        ) =>
                          item.id ===
                          sale.boatId,
                      )
                        ?.name ??
                        "Dock sale"}
                    </strong>
                  </td>
                  <td>
                    {
                      sale.fuelType
                    }
                    <span>
                      {
                        sale.pump
                      }
                    </span>
                  </td>
                  <td>
                    {sale.gallons.toFixed(
                      1,
                    )}{" "}
                    gal
                    <span>
                      {money(
                        sale.pricePerGallon,
                      )}
                      /gal
                    </span>
                  </td>
                  <td>
                    <Badge>
                      {
                        sale.paymentMethod
                      }
                    </Badge>
                  </td>
                  <td>
                    <strong>
                      {money(
                        fuelSaleTotal(
                          sale,
                        ),
                      )}
                    </strong>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      {open && (
        <FuelForm
          onClose={() =>
            setOpen(
              false,
            )
          }
        />
      )}
    </>
  );
}
