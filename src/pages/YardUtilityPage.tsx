import { useMemo, useState } from "react";
import {
  calculateUtilityCharge,
  haulOutIssues,
  meterCycleIssues,
  rankYardBays,
  type MeterCycle,
} from "../marinaWorkflows";
import { money } from "../domain";
import { useWorkflowStore } from "../workflowStore";
import { Badge, Field, PageHeader, statusTone } from "../ui";
import { IssueSummary, SavedStamp, Stat, WorkflowPanel } from "./WorkflowUi";

const electricTariff = {
  id: "tariff_electric_2026",
  utility: "electric" as const,
  unit: "kWh" as const,
  unitRate: 0.24,
  serviceFee: 8,
  taxRate: 0.0725,
  minimumCharge: 12,
  effectiveAt: "2026-01-01",
};

export function YardUtilityPage() {
  const { snapshot, assignYardBay, saveMeterCycle } = useWorkflowStore();
  const [selectedJobId, setSelectedJobId] = useState(
    snapshot.haulOutJobs[0]?.id ?? "",
  );
  const [selectedCycleId, setSelectedCycleId] = useState(
    snapshot.meterCycles[0]?.id ?? "",
  );
  const selectedJob =
    snapshot.haulOutJobs.find((job) => job.id === selectedJobId) ??
    snapshot.haulOutJobs[0];
  const selectedCycle =
    snapshot.meterCycles.find((cycle) => cycle.id === selectedCycleId) ??
    snapshot.meterCycles[0];
  const [cycleDraft, setCycleDraft] = useState<MeterCycle>(selectedCycle);
  const assignments = selectedJob
    ? rankYardBays(selectedJob, snapshot.yardBays)
    : [];
  const jobIssues = selectedJob
    ? haulOutIssues(selectedJob, snapshot.yardBays)
    : [];
  const cycleIssues = meterCycleIssues(cycleDraft);
  const charge = calculateUtilityCharge(cycleDraft, electricTariff);

  const yardMetrics = useMemo(
    () => ({
      open: snapshot.yardBays.filter((bay) => !bay.occupiedBy).length,
      active: snapshot.haulOutJobs.filter(
        (job) => !["complete", "cancelled"].includes(job.status),
      ).length,
      conflicts: snapshot.haulOutJobs.filter(
        (job) => haulOutIssues(job, snapshot.yardBays).length,
      ).length,
    }),
    [snapshot],
  );

  function chooseCycle(id: string) {
    setSelectedCycleId(id);
    const cycle = snapshot.meterCycles.find((item) => item.id === id);
    if (cycle) setCycleDraft(cycle);
  }

  function postCycle() {
    if (cycleIssues.length) return;
    saveMeterCycle({ ...cycleDraft, status: "posted" });
  }

  return (
    <>
      <PageHeader
        eyebrow="Yard & utilities"
        title="Physical operations board"
        description="Plan haul-outs against bay constraints and turn evidenced meter readings into reviewable customer charges."
      />
      <div className="workflow-stats">
        <Stat label="Open yard bays" value={yardMetrics.open} tone="good" />
        <Stat label="Active haul-outs" value={yardMetrics.active} tone="blue" />
        <Stat
          label="Placement conflicts"
          value={yardMetrics.conflicts}
          tone={yardMetrics.conflicts ? "warn" : "good"}
        />
        <Stat label="Meter cycles" value={snapshot.meterCycles.length} />
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel title="Haul-out queue" eyebrow="Lift and bay planning">
          <div className="workflow-list">
            {snapshot.haulOutJobs.map((job) => (
              <button
                key={job.id}
                className={
                  job.id === selectedJob?.id
                    ? "workflow-list__row workflow-list__row--active"
                    : "workflow-list__row"
                }
                onClick={() => setSelectedJobId(job.id)}
              >
                <div>
                  <strong>{job.vesselName}</strong>
                  <span>
                    {job.liftAt.slice(0, 16).replace("T", " ")} · {job.purpose}
                  </span>
                </div>
                <Badge tone={statusTone(job.status)}>{job.status}</Badge>
              </button>
            ))}
          </div>
        </WorkflowPanel>
        {selectedJob && (
          <WorkflowPanel
            title={`${selectedJob.vesselName} placement`}
            eyebrow="Constraint ranking"
          >
            <div className="workflow-detail-grid">
              <div>
                <span>Dimensions</span>
                <strong>
                  {selectedJob.lengthFeet}′ × {selectedJob.beamFeet}′
                </strong>
              </div>
              <div>
                <span>Displacement</span>
                <strong>{selectedJob.weightPounds.toLocaleString()} lb</strong>
              </div>
              <div>
                <span>Lift</span>
                <strong>{new Date(selectedJob.liftAt).toLocaleString()}</strong>
              </div>
              <div>
                <span>Launch</span>
                <strong>
                  {new Date(selectedJob.launchAt).toLocaleString()}
                </strong>
              </div>
            </div>
            <h3>Ranked compatible bays</h3>
            <div className="candidate-list">
              {assignments.map((assignment) => {
                const bay = snapshot.yardBays.find(
                  (item) => item.id === assignment.bayId,
                )!;
                return (
                  <article key={bay.id}>
                    <div>
                      <strong>
                        {bay.code} · {bay.zone}
                      </strong>
                      <span>
                        {bay.maxLengthFeet}′ × {bay.maxBeamFeet}′ ·{" "}
                        {bay.power ? "power" : "no power"} ·{" "}
                        {bay.water ? "water" : "no water"}
                      </span>
                      {assignment.warnings.map((warning) => (
                        <small key={warning}>{warning}</small>
                      ))}
                    </div>
                    <output>{assignment.fitScore}</output>
                    <button
                      className="button button--ghost"
                      onClick={() => assignYardBay(selectedJob.id, bay.id)}
                    >
                      Assign
                    </button>
                  </article>
                );
              })}
            </div>
            <IssueSummary issues={jobIssues} />
          </WorkflowPanel>
        )}
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel title="Meter billing queue" eyebrow="Utility review">
          <div className="workflow-list">
            {snapshot.meterCycles.map((cycle) => (
              <button
                key={cycle.id}
                className={
                  cycle.id === selectedCycleId
                    ? "workflow-list__row workflow-list__row--active"
                    : "workflow-list__row"
                }
                onClick={() => chooseCycle(cycle.id)}
              >
                <div>
                  <strong>
                    {cycle.slipCode} · {cycle.accountName}
                  </strong>
                  <span>
                    {cycle.meterSerial} · {cycle.periodStart}–{cycle.periodEnd}
                  </span>
                </div>
                <Badge tone={statusTone(cycle.status)}>{cycle.status}</Badge>
              </button>
            ))}
          </div>
        </WorkflowPanel>
        <WorkflowPanel
          title="Review utility charge"
          eyebrow="Evidence and tariff"
          actions={<SavedStamp at={snapshot.updatedAt} />}
        >
          <div className="form-grid">
            <Field label="Opening reading">
              <input type="number" value={cycleDraft.openingReading} disabled />
            </Field>
            <Field label="Closing reading">
              <input
                type="number"
                step="0.1"
                value={cycleDraft.closingReading ?? ""}
                onChange={(event) =>
                  setCycleDraft({
                    ...cycleDraft,
                    closingReading: Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label="Reading source">
              <select
                value={cycleDraft.source}
                onChange={(event) =>
                  setCycleDraft({
                    ...cycleDraft,
                    source: event.target.value as MeterCycle["source"],
                  })
                }
              >
                <option value="manual">Manual</option>
                <option value="photo">Photo evidenced</option>
                <option value="estimated">Estimated</option>
              </select>
            </Field>
            <Field label="Photo reference">
              <input
                value={cycleDraft.photoReference ?? ""}
                onChange={(event) =>
                  setCycleDraft({
                    ...cycleDraft,
                    photoReference: event.target.value,
                  })
                }
              />
            </Field>
          </div>
          <div className="charge-breakdown">
            <div>
              <span>Usage</span>
              <strong>
                {charge.usage.toFixed(1)} {electricTariff.unit}
              </strong>
            </div>
            <div>
              <span>Usage charge</span>
              <strong>{money(charge.usageAmount)}</strong>
            </div>
            <div>
              <span>Service fee</span>
              <strong>{money(charge.serviceFee)}</strong>
            </div>
            <div>
              <span>Tax</span>
              <strong>{money(charge.tax)}</strong>
            </div>
            <div className="charge-breakdown__total">
              <span>Total</span>
              <strong>{money(charge.total)}</strong>
            </div>
          </div>
          <IssueSummary issues={cycleIssues} />
          <button
            className="button button--primary"
            disabled={Boolean(cycleIssues.length)}
            onClick={postCycle}
          >
            Post utility charge
          </button>
        </WorkflowPanel>
      </div>
    </>
  );
}
