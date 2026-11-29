import {
  useState,
  type FormEvent,
} from "react";
import {
  dateOnly,
  fuelSaleTotal,
  invoiceBalance,
  invoicePaid,
  invoiceSubtotal,
  invoiceTax,
  invoiceTotal,
  money,
  occupancyForDate,
  type MarinaSettings,
} from "../domain";
import { useStore } from "../store";
import {
  Badge,
  Field,
  Metric,
  Modal,
  Notice,
  PageHeader,
  statusTone,
} from "../ui";

function PaymentForm({
  invoiceId,
  onClose,
}: {
  invoiceId: string;
  onClose: () => void;
}) {
  const {
    data,
    addPayment,
  } = useStore();
  const invoice =
    data.invoices.find(
      (item) =>
        item.id ===
        invoiceId,
    );
  const balance = invoice
    ? invoiceBalance(
        invoice,
        data.payments,
      )
    : 0;
  const [
    amount,
    setAmount,
  ] = useState(
    balance.toFixed(2),
  );
  const [
    method,
    setMethod,
  ] = useState<
    | "cash"
    | "card"
    | "check"
    | "bank"
  >("card");
  const [
    reference,
    setReference,
  ] = useState("");
  const [
    error,
    setError,
  ] = useState("");
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    try {
      if (
        Number(amount) >
        balance + 0.005
      )
        throw new Error(
          "Payment cannot exceed the remaining balance.",
        );
      addPayment({
        invoiceId,
        amount:
          Number(amount),
        method,
        reference,
      });
      onClose();
    } catch (reason) {
      setError(
        reason instanceof
          Error
          ? reason.message
          : "Could not record payment.",
      );
    }
  };
  return (
    <Modal
      title={`Record payment · ${invoice?.number ?? ""}`}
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
        <div className="sale-total">
          <span>
            Balance due
          </span>
          <strong>
            {money(
              balance,
            )}
          </strong>
        </div>
        <div className="form-grid">
          <Field label="Amount">
            <input
              type="number"
              min="0.01"
              max={
                balance
              }
              step="0.01"
              value={
                amount
              }
              onChange={(
                event,
              ) =>
                setAmount(
                  event
                    .target
                    .value,
                )
              }
            />
          </Field>
          <Field label="Method">
            <select
              value={
                method
              }
              onChange={(
                event,
              ) =>
                setMethod(
                  event
                    .target
                    .value as typeof method,
                )
              }
            >
              {[
                "card",
                "cash",
                "check",
                "bank",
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
        <Field
          label="Reference"
          hint="Use an internal receipt or check reference, never full card data."
        >
          <input
            value={
              reference
            }
            onChange={(
              event,
            ) =>
              setReference(
                event
                  .target
                  .value,
              )
            }
            placeholder="Receipt reference"
          />
        </Field>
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
            Apply payment
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function BillingPage() {
  const { data } =
    useStore();
  const [
    paying,
    setPaying,
  ] = useState<
    string | null
  >(null);
  const [
    expanded,
    setExpanded,
  ] = useState<
    string | null
  >(null);
  const receivables =
    data.invoices.reduce(
      (sum, item) =>
        sum +
        invoiceBalance(
          item,
          data.payments,
        ),
      0,
    );
  return (
    <>
      <PageHeader
        eyebrow="Accounts receivable"
        title="Invoices & payments"
        description="Transparent balances, tax calculations, payment history, and aging status."
      />
      <section className="billing-summary">
        <Metric
          label="Open receivables"
          value={money(
            receivables,
          )}
          detail="Across all non-void invoices"
          tone="coral"
        />
        <Metric
          label="Collected"
          value={money(
            data.payments.reduce(
              (
                sum,
                item,
              ) =>
                sum +
                item.amount,
              0,
            ),
          )}
          detail={`${data.payments.length} recorded payments`}
          tone="mint"
        />
        <Metric
          label="Overdue"
          value={String(
            data.invoices.filter(
              (item) =>
                item.status ===
                "overdue",
            ).length,
          )}
          detail="Requires follow-up"
          tone="gold"
        />
      </section>
      <div className="invoice-list">
        {data.invoices.map(
          (invoice) => {
            const customer =
              data.customers.find(
                (item) =>
                  item.id ===
                  invoice.customerId,
              );
            const balance =
              invoiceBalance(
                invoice,
                data.payments,
              );
            const open =
              expanded ===
              invoice.id;
            return (
              <article
                className="invoice-card"
                key={
                  invoice.id
                }
              >
                <button
                  className="invoice-card__summary"
                  onClick={() =>
                    setExpanded(
                      open
                        ? null
                        : invoice.id,
                    )
                  }
                  aria-expanded={
                    open
                  }
                >
                  <span className="invoice-card__chevron">
                    {open
                      ? "−"
                      : "+"}
                  </span>
                  <div>
                    <strong>
                      {
                        invoice.number
                      }
                    </strong>
                    <span>
                      {
                        customer?.name
                      }{" "}
                      ·
                      due{" "}
                      {
                        invoice.dueAt
                      }
                    </span>
                  </div>
                  <Badge
                    tone={statusTone(
                      invoice.status,
                    )}
                  >
                    {
                      invoice.status
                    }
                  </Badge>
                  <div className="invoice-card__amount">
                    <strong>
                      {money(
                        invoiceTotal(
                          invoice,
                        ),
                      )}
                    </strong>
                    <span>
                      {balance
                        ? `${money(balance)} due`
                        : "Settled"}
                    </span>
                  </div>
                </button>
                {open && (
                  <div className="invoice-card__detail">
                    <div className="invoice-lines">
                      {invoice.lines.map(
                        (
                          line,
                        ) => (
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
                                {line.taxable
                                  ? " · taxable"
                                  : ""}
                              </small>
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
                    <dl className="invoice-totals">
                      <div>
                        <dt>
                          Subtotal
                        </dt>
                        <dd>
                          {money(
                            invoiceSubtotal(
                              invoice,
                            ),
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>
                          Tax
                        </dt>
                        <dd>
                          {money(
                            invoiceTax(
                              invoice,
                            ),
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>
                          Paid
                        </dt>
                        <dd>
                          −
                          {money(
                            invoicePaid(
                              invoice,
                              data.payments,
                            ),
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>
                          Balance
                        </dt>
                        <dd>
                          {money(
                            balance,
                          )}
                        </dd>
                      </div>
                    </dl>
                    {balance >
                      0 &&
                      invoice.status !==
                        "void" && (
                        <button
                          className="button button--primary"
                          onClick={() =>
                            setPaying(
                              invoice.id,
                            )
                          }
                        >
                          Record
                          payment
                        </button>
                      )}
                  </div>
                )}
              </article>
            );
          },
        )}
      </div>
      {paying && (
        <PaymentForm
          invoiceId={
            paying
          }
          onClose={() =>
            setPaying(
              null,
            )
          }
        />
      )}
    </>
  );
}

export function ReportsPage() {
  const { data } =
    useStore();
  const occupancy =
    occupancyForDate(
      data,
      dateOnly(
        new Date(),
      ),
    );
  const fuelRevenue =
    data.fuelSales.reduce(
      (sum, sale) =>
        sum +
        fuelSaleTotal(
          sale,
        ),
      0,
    );
  const invoiceRevenue =
    data.invoices.reduce(
      (sum, invoice) =>
        sum +
        invoiceTotal(
          invoice,
        ),
      0,
    );
  const maxFuel =
    Math.max(
      ...data.fuelSales.map(
        (sale) =>
          fuelSaleTotal(
            sale,
          ),
      ),
      1,
    );
  const statuses = [
    "available",
    "occupied",
    "reserved",
    "maintenance",
  ].map((status) => ({
    status,
    count:
      data.slips.filter(
        (slip) =>
          slip.status ===
          status,
      ).length,
  }));
  return (
    <>
      <PageHeader
        eyebrow="Performance"
        title="Reports"
        description="Operational snapshots derived directly from the local marina ledger."
      />
      <section className="metric-grid">
        <Metric
          label="Current occupancy"
          value={`${Math.round(occupancy * 100)}%`}
          detail="Of serviceable inventory"
          tone="blue"
        />
        <Metric
          label="Invoiced revenue"
          value={money(
            invoiceRevenue,
          )}
          detail="Gross invoice value"
          tone="mint"
        />
        <Metric
          label="Fuel revenue"
          value={money(
            fuelRevenue,
          )}
          detail={`${data.fuelSales.reduce((sum, sale) => sum + sale.gallons, 0).toFixed(1)} gallons sold`}
          tone="gold"
        />
        <Metric
          label="Service backlog"
          value={`${data.workOrders.filter((item) => item.status !== "complete").reduce((sum, item) => sum + Math.max(0, item.estimateHours - item.laborHours), 0)} hr`}
          detail="Estimated remaining labor"
          tone="coral"
        />
      </section>
      <div className="report-grid">
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Inventory
              </span>
              <h2>
                Slip
                status
                mix
              </h2>
            </div>
          </div>
          <div className="bar-list">
            {statuses.map(
              (item) => (
                <div
                  key={
                    item.status
                  }
                >
                  <div>
                    <span>
                      {
                        item.status
                      }
                    </span>
                    <strong>
                      {
                        item.count
                      }
                    </strong>
                  </div>
                  <div className="bar-track">
                    <span
                      className={`bar bar--${item.status}`}
                      style={{
                        width: `${data.slips.length ? (item.count / data.slips.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ),
            )}
          </div>
        </section>
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Transactions
              </span>
              <h2>
                Fuel
                ticket
                values
              </h2>
            </div>
          </div>
          <div className="vertical-chart">
            {data.fuelSales.map(
              (sale) => (
                <div
                  key={
                    sale.id
                  }
                >
                  <div
                    className="vertical-chart__bar"
                    style={{
                      height: `${(fuelSaleTotal(sale) / maxFuel) * 150}px`,
                    }}
                    title={money(
                      fuelSaleTotal(
                        sale,
                      ),
                    )}
                  />
                  <span>
                    {
                      sale.pump
                    }
                  </span>
                </div>
              ),
            )}
          </div>
        </section>
        <section className="panel panel--wide">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Service
              </span>
              <h2>
                Labor
                utilization
              </h2>
            </div>
          </div>
          <div className="labor-list">
            {data.workOrders.map(
              (
                order,
              ) => (
                <div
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
                        order.assignedTo
                      }
                    </span>
                  </div>
                  <div className="progress">
                    <span
                      style={{
                        width: `${Math.min(100, order.estimateHours ? (order.laborHours / order.estimateHours) * 100 : 0)}%`,
                      }}
                    />
                  </div>
                  <strong>
                    {
                      order.laborHours
                    }
                    /
                    {
                      order.estimateHours
                    }{" "}
                    hr
                  </strong>
                </div>
              ),
            )}
          </div>
        </section>
      </div>
    </>
  );
}

export function SettingsPage() {
  const {
    data,
    saveSettings,
    resetDemo,
  } = useStore();
  const [form, setForm] =
    useState<MarinaSettings>(
      data.settings,
    );
  const [
    message,
    setMessage,
  ] = useState("");
  const update = <
    K extends
      keyof MarinaSettings,
  >(
    key: K,
    value: MarinaSettings[K],
  ) =>
    setForm(
      (current) => ({
        ...current,
        [key]: value,
      }),
    );
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    try {
      saveSettings(form);
      setMessage(
        "Settings saved locally.",
      );
    } catch (reason) {
      setMessage(
        reason instanceof
          Error
          ? reason.message
          : "Could not save settings.",
      );
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Settings & audit"
        description="Configure operating assumptions and inspect the immutable activity trail."
      />
      <div className="settings-grid">
        <section className="panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Configuration
              </span>
              <h2>
                Marina
                defaults
              </h2>
            </div>
          </div>
          <form
            className="form"
            onSubmit={
              submit
            }
          >
            {message && (
              <Notice
                tone={
                  message.includes(
                    "saved",
                  )
                    ? "success"
                    : "error"
                }
              >
                {message}
              </Notice>
            )}
            <Field label="Marina name">
              <input
                value={
                  form.marinaName
                }
                onChange={(
                  event,
                ) =>
                  update(
                    "marinaName",
                    event
                      .target
                      .value,
                  )
                }
              />
            </Field>
            <Field label="Timezone">
              <select
                value={
                  form.timezone
                }
                onChange={(
                  event,
                ) =>
                  update(
                    "timezone",
                    event
                      .target
                      .value,
                  )
                }
              >
                <option>
                  America/New_York
                </option>
                <option>
                  America/Chicago
                </option>
                <option>
                  America/Los_Angeles
                </option>
                <option>
                  UTC
                </option>
              </select>
            </Field>
            <div className="form-grid">
              <Field label="Tax rate (%)">
                <input
                  type="number"
                  min="0"
                  max="25"
                  step="0.01"
                  value={
                    form.defaultTaxRate *
                    100
                  }
                  onChange={(
                    event,
                  ) =>
                    update(
                      "defaultTaxRate",
                      Number(
                        event
                          .target
                          .value,
                      ) /
                        100,
                    )
                  }
                />
              </Field>
              <Field label="Labor rate">
                <input
                  type="number"
                  min="0"
                  value={
                    form.laborRate
                  }
                  onChange={(
                    event,
                  ) =>
                    update(
                      "laborRate",
                      Number(
                        event
                          .target
                          .value,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Booking horizon (days)">
                <input
                  type="number"
                  min="1"
                  value={
                    form.reservationLeadDays
                  }
                  onChange={(
                    event,
                  ) =>
                    update(
                      "reservationLeadDays",
                      Number(
                        event
                          .target
                          .value,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Cancellation window (hours)">
                <input
                  type="number"
                  min="0"
                  value={
                    form.cancellationHours
                  }
                  onChange={(
                    event,
                  ) =>
                    update(
                      "cancellationHours",
                      Number(
                        event
                          .target
                          .value,
                      ),
                    )
                  }
                />
              </Field>
            </div>
            <div className="form__actions">
              <button className="button button--primary">
                Save
                settings
              </button>
            </div>
          </form>
          <div className="danger-zone">
            <div>
              <strong>
                Reset
                demo
                workspace
              </strong>
              <span>
                Replace
                all local
                changes
                with
                fictional
                sample
                records.
              </span>
            </div>
            <button
              className="button button--danger"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset all local demo data?",
                  )
                ) {
                  resetDemo();
                  setForm(
                    data.settings,
                  );
                }
              }}
            >
              Reset data
            </button>
          </div>
        </section>
        <section className="panel audit-panel">
          <div className="panel__heading">
            <div>
              <span className="eyebrow">
                Activity
              </span>
              <h2>
                Audit
                trail
              </h2>
            </div>
            <span>
              {
                data
                  .audit
                  .length
              }{" "}
              events
            </span>
          </div>
          <div className="audit-list">
            {data.audit.map(
              (
                event,
              ) => (
                <article
                  key={
                    event.id
                  }
                >
                  <span className="audit-list__dot" />
                  <div>
                    <strong>
                      {
                        event.summary
                      }
                    </strong>
                    <span>
                      {
                        event.actor
                      }{" "}
                      ·{" "}
                      {
                        event.entity
                      }{" "}
                      ·{" "}
                      {new Date(
                        event.at,
                      ).toLocaleString()}
                    </span>
                  </div>
                </article>
              ),
            )}
          </div>
        </section>
      </div>
    </>
  );
}
