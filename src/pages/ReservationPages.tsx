import {
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  boatFitsSlip,
  dateOnly,
  daysBetween,
  money,
  type ReservationStatus,
  type WaitlistEntry,
} from "../domain";
import { useStore } from "../store";
import {
  Badge,
  EmptyState,
  Field,
  Modal,
  Notice,
  PageHeader,
  statusTone,
} from "../ui";

const tomorrow = () => {
  const date =
    new Date();
  date.setDate(
    date.getDate() + 1,
  );
  return dateOnly(date);
};

function ReservationForm({
  onClose,
}: {
  onClose: () => void;
}) {
  const {
    data,
    addReservation,
  } = useStore();
  const [
    boatId,
    setBoatId,
  ] = useState(
    data.boats[0]?.id ??
      "",
  );
  const [
    slipId,
    setSlipId,
  ] = useState("");
  const [
    startDate,
    setStartDate,
  ] = useState(
    dateOnly(new Date()),
  );
  const [
    endDate,
    setEndDate,
  ] = useState(
    tomorrow(),
  );
  const [
    source,
    setSource,
  ] = useState<
    | "phone"
    | "walk-in"
    | "web"
    | "returning"
  >("phone");
  const [
    notes,
    setNotes,
  ] = useState("");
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
  const eligible =
    data.slips.filter(
      (slip) =>
        boat &&
        boatFitsSlip(
          boat,
          slip,
        ) &&
        slip.status !==
          "maintenance",
    );
  const selected =
    data.slips.find(
      (slip) =>
        slip.id ===
        slipId,
    );
  const estimated =
    selected
      ? selected.nightlyRate *
        daysBetween(
          startDate,
          endDate,
        )
      : 0;

  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    setError("");
    try {
      addReservation({
        boatId,
        slipId,
        startDate,
        endDate,
        source,
        notes,
        status:
          "confirmed",
      });
      onClose();
    } catch (reason) {
      setError(
        reason instanceof
          Error
          ? reason.message
          : "Could not save reservation.",
      );
    }
  };

  return (
    <Modal
      title="Create reservation"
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
              ) => {
                setBoatId(
                  event
                    .target
                    .value,
                );
                setSlipId(
                  "",
                );
              }}
              required
            >
              {data.boats.map(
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
                    }{" "}
                    ·{" "}
                    {
                      item.lengthFt
                    }{" "}
                    ft
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field
            label="Eligible slip"
            hint={
              eligible.length
                ? "Filtered by length, beam, draft, and maintenance."
                : "No eligible slips found."
            }
          >
            <select
              value={
                slipId
              }
              onChange={(
                event,
              ) =>
                setSlipId(
                  event
                    .target
                    .value,
                )
              }
              required
            >
              <option value="">
                Select a
                slip
              </option>
              {eligible.map(
                (
                  slip,
                ) => (
                  <option
                    key={
                      slip.id
                    }
                    value={
                      slip.id
                    }
                  >
                    Dock{" "}
                    {
                      slip.dock
                    }{" "}
                    ·{" "}
                    {
                      slip.number
                    }{" "}
                    ·{" "}
                    {money(
                      slip.nightlyRate,
                    )}
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Arrival">
            <input
              type="date"
              value={
                startDate
              }
              onChange={(
                event,
              ) =>
                setStartDate(
                  event
                    .target
                    .value,
                )
              }
              required
            />
          </Field>
          <Field label="Departure">
            <input
              type="date"
              value={
                endDate
              }
              min={
                startDate
              }
              onChange={(
                event,
              ) =>
                setEndDate(
                  event
                    .target
                    .value,
                )
              }
              required
            />
          </Field>
          <Field label="Source">
            <select
              value={
                source
              }
              onChange={(
                event,
              ) =>
                setSource(
                  event
                    .target
                    .value as typeof source,
                )
              }
            >
              {[
                "phone",
                "walk-in",
                "web",
                "returning",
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
          <Field label="Estimated slip charge">
            <output className="calculated">
              {money(
                estimated,
              )}
            </output>
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            rows={3}
            value={notes}
            onChange={(
              event,
            ) =>
              setNotes(
                event
                  .target
                  .value,
              )
            }
            placeholder="Arrival details, service needs, or accommodations…"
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
            Confirm
            reservation
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReservationsPage() {
  const {
    data,
    updateReservationStatus,
  } = useStore();
  const [
    params,
    setParams,
  ] = useSearchParams();
  const [
    status,
    setStatus,
  ] = useState("active");
  const open =
    params.get("new") ===
    "1";
  const close = () => {
    const next =
      new URLSearchParams(
        params,
      );
    next.delete("new");
    setParams(next);
  };
  const filtered =
    data.reservations.filter(
      (reservation) =>
        status ===
          "all" ||
        (status ===
        "active"
          ? ![
              "cancelled",
              "completed",
            ].includes(
              reservation.status,
            )
          : reservation.status ===
            status),
    );
  return (
    <>
      <PageHeader
        eyebrow="Stay management"
        title="Reservations"
        description="Conflict-aware bookings with vessel fit checks and status workflows."
        actions={
          <button
            className="button button--primary"
            onClick={() =>
              setParams({
                new: "1",
              })
            }
          >
            New
            reservation
          </button>
        }
      />
      <div className="toolbar">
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
            <option value="active">
              Active
            </option>
            <option value="all">
              All
            </option>
            {[
              "inquiry",
              "confirmed",
              "checked-in",
              "completed",
              "cancelled",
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
          reservations
        </span>
      </div>
      {filtered.length ===
      0 ? (
        <EmptyState title="No reservations here">
          Create a
          reservation or
          choose another
          status.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  Stay
                </th>
                <th>
                  Boat /
                  customer
                </th>
                <th>
                  Slip
                </th>
                <th>
                  Nights
                </th>
                <th>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(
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
                  const customer =
                    data.customers.find(
                      (
                        item,
                      ) =>
                        item.id ===
                        boat?.customerId,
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
                    <tr
                      key={
                        reservation.id
                      }
                    >
                      <td>
                        <strong>
                          {
                            reservation.startDate
                          }
                        </strong>
                        <span>
                          to{" "}
                          {
                            reservation.endDate
                          }
                        </span>
                      </td>
                      <td>
                        <strong>
                          {
                            boat?.name
                          }
                        </strong>
                        <span>
                          {
                            customer?.name
                          }
                        </span>
                      </td>
                      <td>
                        Dock{" "}
                        {
                          slip?.dock
                        }{" "}
                        ·{" "}
                        {
                          slip?.number
                        }
                      </td>
                      <td>
                        {daysBetween(
                          reservation.startDate,
                          reservation.endDate,
                        )}
                      </td>
                      <td>
                        <select
                          className={`status-select status-select--${reservation.status}`}
                          value={
                            reservation.status
                          }
                          aria-label={`Status for ${boat?.name}`}
                          onChange={(
                            event,
                          ) =>
                            updateReservationStatus(
                              reservation.id,
                              event
                                .target
                                .value as ReservationStatus,
                            )
                          }
                        >
                          {[
                            "inquiry",
                            "confirmed",
                            "checked-in",
                            "completed",
                            "cancelled",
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
                      </td>
                    </tr>
                  );
                },
              )}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <ReservationForm
          onClose={close}
        />
      )}
    </>
  );
}

function WaitlistForm({
  onClose,
}: {
  onClose: () => void;
}) {
  const {
    data,
    addWaitlist,
  } = useStore();
  const [
    boatId,
    setBoatId,
  ] = useState(
    data.boats[0]?.id ??
      "",
  );
  const [
    start,
    setStart,
  ] = useState(
    dateOnly(new Date()),
  );
  const [end, setEnd] =
    useState(tomorrow());
  const [
    priority,
    setPriority,
  ] = useState<
    WaitlistEntry["priority"]
  >("normal");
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
  const submit = (
    event: FormEvent,
  ) => {
    event.preventDefault();
    if (!boat) return;
    try {
      addWaitlist({
        boatId,
        customerId:
          boat.customerId,
        desiredStart:
          start,
        desiredEnd: end,
        minLengthFt:
          boat.lengthFt,
        priority,
      });
      onClose();
    } catch (reason) {
      setError(
        reason instanceof
          Error
          ? reason.message
          : "Could not add waitlist entry.",
      );
    }
  };
  return (
    <Modal
      title="Add to waitlist"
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
              (item) => (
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
        <div className="form-grid">
          <Field label="Desired arrival">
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
          <Field label="Desired departure">
            <input
              type="date"
              value={end}
              min={start}
              onChange={(
                event,
              ) =>
                setEnd(
                  event
                    .target
                    .value,
                )
              }
            />
          </Field>
          <Field label="Priority">
            <select
              value={
                priority
              }
              onChange={(
                event,
              ) =>
                setPriority(
                  event
                    .target
                    .value as WaitlistEntry["priority"],
                )
              }
            >
              {[
                "normal",
                "returning",
                "emergency",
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
          <Field label="Minimum slip length">
            <output className="calculated">
              {boat?.lengthFt ??
                0}{" "}
              ft
            </output>
          </Field>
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
            Add request
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function WaitlistPage() {
  const {
    data,
    updateWaitlistStatus,
  } = useStore();
  const [open, setOpen] =
    useState(false);
  const sorted = useMemo(
    () =>
      [
        ...data.waitlist,
      ].sort(
        (a, b) =>
          ({
            emergency: 0,
            returning: 1,
            normal: 2,
          })[
            a.priority
          ] -
          {
            emergency: 0,
            returning: 1,
            normal: 2,
          }[b.priority],
      ),
    [data.waitlist],
  );
  return (
    <>
      <PageHeader
        eyebrow="Demand queue"
        title="Waitlist"
        description="Prioritize unmet berth demand and turn open inventory into offers."
        actions={
          <button
            className="button button--primary"
            onClick={() =>
              setOpen(
                true,
              )
            }
          >
            Add request
          </button>
        }
      />
      {sorted.length ===
      0 ? (
        <EmptyState title="Waitlist is clear">
          New berth
          requests will
          appear here.
        </EmptyState>
      ) : (
        <div className="waitlist">
          {sorted.map(
            (
              entry,
              index,
            ) => {
              const boat =
                data.boats.find(
                  (
                    item,
                  ) =>
                    item.id ===
                    entry.boatId,
                );
              const customer =
                data.customers.find(
                  (
                    item,
                  ) =>
                    item.id ===
                    entry.customerId,
                );
              const matches =
                data.slips.filter(
                  (
                    slip,
                  ) =>
                    boat &&
                    boatFitsSlip(
                      boat,
                      slip,
                    ) &&
                    slip.status ===
                      "available",
                ).length;
              return (
                <article
                  className="wait-card"
                  key={
                    entry.id
                  }
                >
                  <span className="wait-card__rank">
                    {index +
                      1}
                  </span>
                  <div className="wait-card__main">
                    <div>
                      <h2>
                        {
                          boat?.name
                        }
                      </h2>
                      <Badge
                        tone={statusTone(
                          entry.priority,
                        )}
                      >
                        {
                          entry.priority
                        }
                      </Badge>
                    </div>
                    <p>
                      {
                        customer?.name
                      }{" "}
                      ·{" "}
                      {
                        entry.desiredStart
                      }{" "}
                      →{" "}
                      {
                        entry.desiredEnd
                      }{" "}
                      ·
                      needs{" "}
                      {
                        entry.minLengthFt
                      }
                      +
                      ft
                    </p>
                    <span
                      className={
                        matches
                          ? "match-good"
                          : "match-none"
                      }
                    >
                      {
                        matches
                      }{" "}
                      currently
                      compatible{" "}
                      {matches ===
                      1
                        ? "slip"
                        : "slips"}
                    </span>
                  </div>
                  <select
                    value={
                      entry.status
                    }
                    onChange={(
                      event,
                    ) =>
                      updateWaitlistStatus(
                        entry.id,
                        event
                          .target
                          .value as WaitlistEntry["status"],
                      )
                    }
                  >
                    {[
                      "waiting",
                      "offered",
                      "booked",
                      "closed",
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
                </article>
              );
            },
          )}
        </div>
      )}
      {open && (
        <WaitlistForm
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
