import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  initialWorkflowSnapshot,
  type EnvironmentalEvent,
  type GuestArrival,
  type HaulOutJob,
  type InsuranceCertificate,
  type MeterCycle,
  type PortalServiceRequest,
  type ShiftHandoff,
  type VendorPurchase,
  type WorkflowSnapshot,
} from "./marinaWorkflows";

const WORKFLOW_STORAGE_KEY = "slipway-workflows-v1";

function freshSnapshot(): WorkflowSnapshot {
  return structuredClone(initialWorkflowSnapshot);
}

function loadSnapshot(): WorkflowSnapshot {
  try {
    const raw = localStorage.getItem(WORKFLOW_STORAGE_KEY);
    if (!raw) return freshSnapshot();
    const parsed = JSON.parse(raw) as Partial<WorkflowSnapshot>;
    if (
      !Array.isArray(parsed.haulOutJobs) ||
      !Array.isArray(parsed.guestArrivals) ||
      !Array.isArray(parsed.serviceRequests)
    ) {
      return freshSnapshot();
    }
    return { ...freshSnapshot(), ...parsed };
  } catch {
    return freshSnapshot();
  }
}

interface WorkflowStoreValue {
  snapshot: WorkflowSnapshot;
  persistenceError: string;
  saveHaulOut: (job: HaulOutJob) => void;
  saveGuestArrival: (arrival: GuestArrival) => void;
  saveMeterCycle: (cycle: MeterCycle) => void;
  saveEnvironmentalEvent: (event: EnvironmentalEvent) => void;
  saveCertificate: (certificate: InsuranceCertificate) => void;
  saveHandoff: (handoff: ShiftHandoff) => void;
  savePurchase: (purchase: VendorPurchase) => void;
  saveServiceRequest: (request: PortalServiceRequest) => void;
  assignYardBay: (jobId: string, bayId: string) => void;
  resetWorkflows: () => void;
}

const WorkflowStoreContext = createContext<WorkflowStoreValue | null>(null);

function replaceById<T extends { id: string }>(items: T[], next: T): T[] {
  return items.some((item) => item.id === next.id)
    ? items.map((item) => (item.id === next.id ? next : item))
    : [next, ...items];
}

export function WorkflowStoreProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<WorkflowSnapshot>(loadSnapshot);
  const [persistenceError, setPersistenceError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify(snapshot));
      setPersistenceError("");
    } catch {
      setPersistenceError(
        "Workflow changes are in memory but could not be saved in this browser.",
      );
    }
  }, [snapshot]);

  const update = useCallback(
    (recipe: (current: WorkflowSnapshot) => WorkflowSnapshot) => {
      setSnapshot((current) => ({
        ...recipe(current),
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const saveHaulOut = useCallback(
    (job: HaulOutJob) => {
      update((current) => ({
        ...current,
        haulOutJobs: replaceById(current.haulOutJobs, job),
      }));
    },
    [update],
  );

  const saveGuestArrival = useCallback(
    (arrival: GuestArrival) => {
      update((current) => ({
        ...current,
        guestArrivals: replaceById(current.guestArrivals, arrival),
      }));
    },
    [update],
  );

  const saveMeterCycle = useCallback(
    (cycle: MeterCycle) => {
      update((current) => ({
        ...current,
        meterCycles: replaceById(current.meterCycles, cycle),
      }));
    },
    [update],
  );

  const saveEnvironmentalEvent = useCallback(
    (event: EnvironmentalEvent) => {
      update((current) => ({
        ...current,
        environmentalEvents: replaceById(current.environmentalEvents, event),
      }));
    },
    [update],
  );

  const saveCertificate = useCallback(
    (certificate: InsuranceCertificate) => {
      update((current) => ({
        ...current,
        certificates: replaceById(current.certificates, certificate),
      }));
    },
    [update],
  );

  const saveHandoff = useCallback(
    (handoff: ShiftHandoff) => {
      update((current) => ({
        ...current,
        handoffs: replaceById(current.handoffs, handoff),
      }));
    },
    [update],
  );

  const savePurchase = useCallback(
    (purchase: VendorPurchase) => {
      update((current) => ({
        ...current,
        purchases: replaceById(current.purchases, purchase),
      }));
    },
    [update],
  );

  const saveServiceRequest = useCallback(
    (request: PortalServiceRequest) => {
      update((current) => ({
        ...current,
        serviceRequests: replaceById(current.serviceRequests, request),
      }));
    },
    [update],
  );

  const assignYardBay = useCallback(
    (jobId: string, bayId: string) => {
      update((current) => ({
        ...current,
        haulOutJobs: current.haulOutJobs.map((job) =>
          job.id === jobId ? { ...job, bayId, status: "ready" } : job,
        ),
        yardBays: current.yardBays.map((bay) => {
          if (bay.occupiedBy === jobId && bay.id !== bayId)
            return { ...bay, occupiedBy: undefined };
          if (bay.id === bayId) return { ...bay, occupiedBy: jobId };
          return bay;
        }),
      }));
    },
    [update],
  );

  const resetWorkflows = useCallback(() => {
    setSnapshot(freshSnapshot());
    setPersistenceError("");
  }, []);

  const value = useMemo<WorkflowStoreValue>(
    () => ({
      snapshot,
      persistenceError,
      saveHaulOut,
      saveGuestArrival,
      saveMeterCycle,
      saveEnvironmentalEvent,
      saveCertificate,
      saveHandoff,
      savePurchase,
      saveServiceRequest,
      assignYardBay,
      resetWorkflows,
    }),
    [
      snapshot,
      persistenceError,
      saveHaulOut,
      saveGuestArrival,
      saveMeterCycle,
      saveEnvironmentalEvent,
      saveCertificate,
      saveHandoff,
      savePurchase,
      saveServiceRequest,
      assignYardBay,
      resetWorkflows,
    ],
  );

  return (
    <WorkflowStoreContext.Provider value={value}>
      {children}
    </WorkflowStoreContext.Provider>
  );
}

export function useWorkflowStore(): WorkflowStoreValue {
  const context = useContext(WorkflowStoreContext);
  if (!context)
    throw new Error(
      "useWorkflowStore must be used inside WorkflowStoreProvider",
    );
  return context;
}
