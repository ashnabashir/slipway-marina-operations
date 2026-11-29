import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { seedData } from "./seed";
import {
  recomputeInvoiceStatus,
  reservationIssues,
  uid,
  type AuditEvent,
  type FuelSale,
  type Id,
  type Invoice,
  type MarinaData,
  type MarinaSettings,
  type Payment,
  type Reservation,
  type Slip,
  type WaitlistEntry,
  type WorkOrder,
} from "./domain";

const STORAGE_KEY =
  "slipway-marina-v1";

function cloneSeed(): MarinaData {
  return structuredClone(
    seedData,
  );
}

function loadData(): MarinaData {
  try {
    const saved =
      localStorage.getItem(
        STORAGE_KEY,
      );
    if (!saved)
      return cloneSeed();
    const parsed =
      JSON.parse(
        saved,
      ) as Partial<MarinaData>;
    if (
      !Array.isArray(
        parsed.slips,
      ) ||
      !Array.isArray(
        parsed.reservations,
      ) ||
      !parsed.settings
    )
      return cloneSeed();
    return {
      ...cloneSeed(),
      ...parsed,
    };
  } catch {
    return cloneSeed();
  }
}

interface StoreValue {
  data: MarinaData;
  busy: boolean;
  error: string | null;
  clearError: () => void;
  addReservation: (
    input: Omit<
      Reservation,
      "id" | "createdAt"
    >,
  ) => Reservation;
  updateReservationStatus: (
    id: Id,
    status: Reservation["status"],
  ) => void;
  updateSlipStatus: (
    id: Id,
    status: Slip["status"],
  ) => void;
  updateWorkOrder: (
    id: Id,
    patch: Partial<WorkOrder>,
  ) => void;
  addFuelSale: (
    sale: Omit<
      FuelSale,
      "id" | "soldAt"
    >,
  ) => void;
  addPayment: (
    payment: Omit<
      Payment,
      "id" | "paidAt"
    >,
  ) => void;
  addWaitlist: (
    entry: Omit<
      WaitlistEntry,
      | "id"
      | "createdAt"
      | "status"
    >,
  ) => void;
  updateWaitlistStatus: (
    id: Id,
    status: WaitlistEntry["status"],
  ) => void;
  saveSettings: (
    settings: MarinaSettings,
  ) => void;
  resetDemo: () => void;
}

const StoreContext =
  createContext<StoreValue | null>(
    null,
  );

function audit(
  action: string,
  entity: string,
  entityId: Id,
  summary: string,
): AuditEvent {
  return {
    id: uid("audit"),
    at: new Date().toISOString(),
    actor:
      "Harbor office",
    action,
    entity,
    entityId,
    summary,
  };
}

export function StoreProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [data, setData] =
    useState<MarinaData>(
      loadData,
    );
  const [busy, setBusy] =
    useState(true);
  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  useEffect(() => {
    const timer =
      window.setTimeout(
        () =>
          setBusy(false),
        350,
      );
    return () =>
      window.clearTimeout(
        timer,
      );
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(
          data,
        ),
      );
    } catch {
      setError(
        "Changes are in memory, but this browser could not persist them.",
      );
    }
  }, [data]);

  const addReservation =
    useCallback(
      (
        input: Omit<
          Reservation,
          | "id"
          | "createdAt"
        >,
      ) => {
        const issues =
          reservationIssues(
            input,
            data,
          );
        if (
          issues.length
        )
          throw new Error(
            issues
              .map(
                (
                  issue,
                ) =>
                  issue.message,
              )
              .join(" "),
          );
        const reservation: Reservation =
          {
            ...input,
            id: uid(
              "res",
            ),
            createdAt:
              new Date().toISOString(),
          };
        setData(
          (current) => ({
            ...current,
            reservations:
              [
                reservation,
                ...current.reservations,
              ],
            audit: [
              audit(
                "reservation.created",
                "reservation",
                reservation.id,
                `Created reservation for ${input.startDate} through ${input.endDate}.`,
              ),
              ...current.audit,
            ],
          }),
        );
        return reservation;
      },
      [data],
    );

  const updateReservationStatus =
    useCallback(
      (
        id: Id,
        status: Reservation["status"],
      ) => {
        setData(
          (current) => ({
            ...current,
            reservations:
              current.reservations.map(
                (
                  item,
                ) =>
                  item.id ===
                  id
                    ? {
                        ...item,
                        status,
                      }
                    : item,
              ),
            audit: [
              audit(
                "reservation.status",
                "reservation",
                id,
                `Changed reservation status to ${status}.`,
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const updateSlipStatus =
    useCallback(
      (
        id: Id,
        status: Slip["status"],
      ) => {
        setData(
          (current) => ({
            ...current,
            slips:
              current.slips.map(
                (
                  item,
                ) =>
                  item.id ===
                  id
                    ? {
                        ...item,
                        status,
                      }
                    : item,
              ),
            audit: [
              audit(
                "slip.status",
                "slip",
                id,
                `Changed slip status to ${status}.`,
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const updateWorkOrder =
    useCallback(
      (
        id: Id,
        patch: Partial<WorkOrder>,
      ) => {
        setData(
          (current) => ({
            ...current,
            workOrders:
              current.workOrders.map(
                (
                  item,
                ) =>
                  item.id ===
                  id
                    ? {
                        ...item,
                        ...patch,
                      }
                    : item,
              ),
            audit: [
              audit(
                "work-order.updated",
                "work order",
                id,
                "Updated work order details.",
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const addFuelSale =
    useCallback(
      (
        input: Omit<
          FuelSale,
          "id" | "soldAt"
        >,
      ) => {
        if (
          !Number.isFinite(
            input.gallons,
          ) ||
          input.gallons <=
            0
        )
          throw new Error(
            "Gallons must be greater than zero.",
          );
        if (
          !Number.isFinite(
            input.pricePerGallon,
          ) ||
          input.pricePerGallon <=
            0
        )
          throw new Error(
            "Price must be greater than zero.",
          );
        const sale: FuelSale =
          {
            ...input,
            id: uid(
              "fuel",
            ),
            soldAt:
              new Date().toISOString(),
          };
        setData(
          (current) => ({
            ...current,
            fuelSales: [
              sale,
              ...current.fuelSales,
            ],
            audit: [
              audit(
                "fuel.sale.created",
                "fuel sale",
                sale.id,
                `Sold ${sale.gallons.toFixed(1)} gallons of ${sale.fuelType}.`,
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const addPayment =
    useCallback(
      (
        input: Omit<
          Payment,
          "id" | "paidAt"
        >,
      ) => {
        const invoice =
          data.invoices.find(
            (item) =>
              item.id ===
              input.invoiceId,
          );
        if (!invoice)
          throw new Error(
            "Invoice not found.",
          );
        if (
          !Number.isFinite(
            input.amount,
          ) ||
          input.amount <=
            0
        )
          throw new Error(
            "Payment must be greater than zero.",
          );
        const payment: Payment =
          {
            ...input,
            id: uid(
              "pay",
            ),
            paidAt:
              new Date().toISOString(),
          };
        setData(
          (current) => {
            const payments =
              [
                payment,
                ...current.payments,
              ];
            const invoices: Invoice[] =
              current.invoices.map(
                (
                  item,
                ) =>
                  item.id ===
                  invoice.id
                    ? {
                        ...item,
                        status:
                          recomputeInvoiceStatus(
                            item,
                            payments,
                          ),
                      }
                    : item,
              );
            return {
              ...current,
              payments,
              invoices,
              audit: [
                audit(
                  "payment.recorded",
                  "invoice",
                  invoice.id,
                  `Recorded payment of $${payment.amount.toFixed(2)}.`,
                ),
                ...current.audit,
              ],
            };
          },
        );
      },
      [data.invoices],
    );

  const addWaitlist =
    useCallback(
      (
        input: Omit<
          WaitlistEntry,
          | "id"
          | "createdAt"
          | "status"
        >,
      ) => {
        if (
          input.desiredEnd <=
          input.desiredStart
        )
          throw new Error(
            "Desired departure must be after arrival.",
          );
        const entry: WaitlistEntry =
          {
            ...input,
            id: uid(
              "wait",
            ),
            createdAt:
              new Date().toISOString(),
            status:
              "waiting",
          };
        setData(
          (current) => ({
            ...current,
            waitlist: [
              entry,
              ...current.waitlist,
            ],
            audit: [
              audit(
                "waitlist.created",
                "waitlist entry",
                entry.id,
                "Added customer to waitlist.",
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const updateWaitlistStatus =
    useCallback(
      (
        id: Id,
        status: WaitlistEntry["status"],
      ) => {
        setData(
          (current) => ({
            ...current,
            waitlist:
              current.waitlist.map(
                (
                  item,
                ) =>
                  item.id ===
                  id
                    ? {
                        ...item,
                        status,
                      }
                    : item,
              ),
            audit: [
              audit(
                "waitlist.status",
                "waitlist entry",
                id,
                `Changed waitlist status to ${status}.`,
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const saveSettings =
    useCallback(
      (
        settings: MarinaSettings,
      ) => {
        if (
          !settings.marinaName.trim()
        )
          throw new Error(
            "Marina name is required.",
          );
        if (
          settings.defaultTaxRate <
            0 ||
          settings.defaultTaxRate >
            0.25
        )
          throw new Error(
            "Tax rate must be between 0% and 25%.",
          );
        setData(
          (current) => ({
            ...current,
            settings,
            audit: [
              audit(
                "settings.updated",
                "settings",
                "global",
                "Updated marina settings.",
              ),
              ...current.audit,
            ],
          }),
        );
      },
      [],
    );

  const resetDemo =
    useCallback(() => {
      setData(
        cloneSeed(),
      );
      setError(null);
    }, []);

  const value =
    useMemo<StoreValue>(
      () => ({
        data,
        busy,
        error,
        clearError: () =>
          setError(null),
        addReservation,
        updateReservationStatus,
        updateSlipStatus,
        updateWorkOrder,
        addFuelSale,
        addPayment,
        addWaitlist,
        updateWaitlistStatus,
        saveSettings,
        resetDemo,
      }),
      [
        data,
        busy,
        error,
        addReservation,
        updateReservationStatus,
        updateSlipStatus,
        updateWorkOrder,
        addFuelSale,
        addPayment,
        addWaitlist,
        updateWaitlistStatus,
        saveSettings,
        resetDemo,
      ],
    );

  return (
    <StoreContext.Provider
      value={value}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const context =
    useContext(
      StoreContext,
    );
  if (!context)
    throw new Error(
      "useStore must be used inside StoreProvider",
    );
  return context;
}
