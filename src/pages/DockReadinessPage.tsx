import { useEffect, useMemo, useState } from "react";
import {
  buildPumpoutRoute,
  deriveCorrectiveWork,
  initialDockReadiness,
  observationIssues,
  roundCompletion,
  roundIssues,
  stormPlanIssues,
  stormReadiness,
  triggerActivated,
  type DockReadinessSnapshot,
  type RoundObservation,
} from "../dockReadiness";
import { Badge, Field, PageHeader, statusTone } from "../ui";
import { IssueSummary, ProgressMeter, Stat, WorkflowPanel } from "./WorkflowUi";

const STORAGE_KEY = "slipway-dock-readiness-v1";

function loadReadiness(): DockReadinessSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialDockReadiness);
    const parsed = JSON.parse(raw) as DockReadinessSnapshot;
    if (
      !Array.isArray(parsed.assets) ||
      !Array.isArray(parsed.rounds) ||
      !Array.isArray(parsed.stormPlans)
    ) {
      return structuredClone(initialDockReadiness);
    }
    return {
      ...structuredClone(initialDockReadiness),
      ...parsed,
    };
  } catch {
    return structuredClone(initialDockReadiness);
  }
}

export function DockReadinessPage() {
  const [data, setData] = useState<DockReadinessSnapshot>(loadReadiness);
  const activeRound = data.rounds[0];
  const stormPlan = data.stormPlans[0];
  const remainingAssets = activeRound.requiredAssetIds
    .filter(
      (id) =>
        !activeRound.observations.some(
          (observation) => observation.assetId === id,
        ),
    )
    .map((id) => data.assets.find((asset) => asset.id === id))
    .filter(Boolean);
  const [observation, setObservation] = useState<RoundObservation>({
    id: `observation_${Date.now()}`,
    assetId: remainingAssets[0]?.id ?? data.assets[0].id,
    observedAt: "2026-11-29T12:00",
    condition: "serviceable",
    note: "",
  });
  const observationValidation = observationIssues(observation, data.assets);
  const roundValidation = roundIssues(activeRound, data.assets);
  const stormValidation = stormPlanIssues(stormPlan);
  const pumpoutRoute = buildPumpoutRoute(
    data.pumpoutRequests,
    "River Patel",
    "2026-11-29",
    100,
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const metrics = useMemo(
    () => ({
      dueAssets: data.assets.filter(
        (asset) => asset.nextInspectionAt <= "2026-11-29",
      ).length,
      unsafeAssets: data.assets.filter((asset) =>
        ["unsafe", "out-of-service"].includes(asset.condition),
      ).length,
      openCorrective: data.correctiveWork.filter(
        (work) => work.status !== "complete",
      ).length,
      activeTriggers: stormPlan.triggers.filter(triggerActivated).length,
    }),
    [data, stormPlan],
  );

  function recordObservation() {
    if (observationValidation.length) return;
    const asset = data.assets.find((item) => item.id === observation.assetId)!;
    const normalized = {
      ...observation,
      observedAt: new Date(observation.observedAt).toISOString(),
    };
    const corrective = deriveCorrectiveWork(normalized, asset);
    setData((current) => ({
      ...current,
      assets: current.assets.map((item) =>
        item.id === asset.id
          ? {
              ...item,
              condition: normalized.condition,
              lastInspectedAt: normalized.observedAt.slice(0, 10),
              notes: normalized.note,
            }
          : item,
      ),
      rounds: current.rounds.map((round) =>
        round.id === activeRound.id
          ? {
              ...round,
              observations: [...round.observations, normalized],
              status: "in-progress",
            }
          : round,
      ),
      correctiveWork: corrective
        ? [corrective, ...current.correctiveWork]
        : current.correctiveWork,
    }));
    const nextAsset = remainingAssets.find(
      (item) => item?.id !== observation.assetId,
    );
    setObservation({
      id: `observation_${Date.now()}`,
      assetId: nextAsset?.id ?? data.assets[0].id,
      observedAt: "2026-11-29T12:00",
      condition: "serviceable",
      note: "",
    });
  }

  function completeStormAction(id: string) {
    setData((current) => ({
      ...current,
      stormPlans: current.stormPlans.map((plan) =>
        plan.id === stormPlan.id
          ? {
              ...plan,
              actions: plan.actions.map((action) =>
                action.id === id
                  ? {
                      ...action,
                      completedAt: action.completedAt
                        ? undefined
                        : new Date().toISOString(),
                    }
                  : action,
              ),
            }
          : plan,
      ),
    }));
  }

  function closeRound() {
    const candidate = {
      ...activeRound,
      status: "closed" as const,
      completedAt: new Date().toISOString(),
    };
    if (roundIssues(candidate, data.assets).length) return;
    setData((current) => ({
      ...current,
      rounds: current.rounds.map((round) =>
        round.id === candidate.id ? candidate : round,
      ),
    }));
  }

  return (
    <>
      <PageHeader
        eyebrow="Dock readiness"
        title="Inspection rounds & storm preparation"
        description="Inspect safety-critical dock assets, create corrective work from field observations, and execute objective heavy-weather actions."
      />
      <div className="workflow-stats">
        <Stat
          label="Assets due today"
          value={metrics.dueAssets}
          tone={metrics.dueAssets ? "warn" : "good"}
        />
        <Stat
          label="Unsafe assets"
          value={metrics.unsafeAssets}
          tone={metrics.unsafeAssets ? "bad" : "good"}
        />
        <Stat
          label="Open corrective work"
          value={metrics.openCorrective}
          tone="blue"
        />
        <Stat
          label="Active storm triggers"
          value={metrics.activeTriggers}
          tone={metrics.activeTriggers ? "warn" : "neutral"}
        />
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={activeRound.title}
          eyebrow="Active dock round"
          actions={
            <Badge tone={statusTone(activeRound.status)}>
              {activeRound.status}
            </Badge>
          }
        >
          <ProgressMeter
            value={roundCompletion(activeRound)}
            label="Required assets inspected"
          />
          <div className="workflow-detail-grid">
            <div>
              <span>Assigned</span>
              <strong>{activeRound.assignedTo}</strong>
            </div>
            <div>
              <span>Docks</span>
              <strong>{activeRound.docks.join(", ")}</strong>
            </div>
            <div>
              <span>Tide</span>
              <strong>{activeRound.tide}</strong>
            </div>
            <div>
              <span>Conditions</span>
              <strong>{activeRound.weather}</strong>
            </div>
          </div>
          <div className="asset-round-list">
            {activeRound.requiredAssetIds.map((id) => {
              const asset = data.assets.find((item) => item.id === id)!;
              const result = activeRound.observations.find(
                (item) => item.assetId === id,
              );
              return (
                <article key={id}>
                  <span
                    className={
                      result ? "round-check round-check--done" : "round-check"
                    }
                  >
                    {result ? "✓" : "○"}
                  </span>
                  <div>
                    <strong>{asset.label}</strong>
                    <span>
                      {asset.location} · {asset.kind}
                    </span>
                  </div>
                  <Badge
                    tone={result ? statusTone(result.condition) : "neutral"}
                  >
                    {result?.condition ?? "pending"}
                  </Badge>
                </article>
              );
            })}
          </div>
          <IssueSummary issues={roundValidation} />
          <button
            className="button button--primary"
            disabled={roundCompletion(activeRound) < 100}
            onClick={closeRound}
          >
            Close inspection round
          </button>
        </WorkflowPanel>
        <WorkflowPanel
          title="Record asset observation"
          eyebrow="Field inspection entry"
        >
          <div className="form-grid">
            <Field label="Asset">
              <select
                value={observation.assetId}
                onChange={(event) =>
                  setObservation({
                    ...observation,
                    assetId: event.target.value,
                  })
                }
              >
                {data.assets.map((asset) => (
                  <option value={asset.id} key={asset.id}>
                    {asset.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Condition">
              <select
                value={observation.condition}
                onChange={(event) =>
                  setObservation({
                    ...observation,
                    condition: event.target
                      .value as RoundObservation["condition"],
                  })
                }
              >
                <option value="serviceable">Serviceable</option>
                <option value="watch">Watch</option>
                <option value="unsafe">Unsafe</option>
                <option value="out-of-service">Out of service</option>
              </select>
            </Field>
            <Field label="Observed at">
              <input
                type="datetime-local"
                value={observation.observedAt.slice(0, 16)}
                onChange={(event) =>
                  setObservation({
                    ...observation,
                    observedAt: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Photo reference">
              <input
                value={observation.photoReference ?? ""}
                onChange={(event) =>
                  setObservation({
                    ...observation,
                    photoReference: event.target.value,
                  })
                }
              />
            </Field>
          </div>
          <Field label="Factual observation">
            <textarea
              rows={3}
              value={observation.note}
              onChange={(event) =>
                setObservation({ ...observation, note: event.target.value })
              }
            />
          </Field>
          <Field label="Immediate control">
            <input
              value={observation.immediateControl ?? ""}
              onChange={(event) =>
                setObservation({
                  ...observation,
                  immediateControl: event.target.value,
                })
              }
            />
          </Field>
          <IssueSummary issues={observationValidation} />
          <button
            className="button button--primary"
            disabled={Boolean(observationValidation.length)}
            onClick={recordObservation}
          >
            Record observation
          </button>
        </WorkflowPanel>
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title={stormPlan.eventName}
          eyebrow="Heavy-weather activation"
          actions={<Badge tone="warn">{stormPlan.status}</Badge>}
        >
          <ProgressMeter
            value={stormReadiness(stormPlan)}
            label={`${stormPlan.phase} phase readiness`}
          />
          <div className="trigger-grid">
            {stormPlan.triggers.map((trigger) => (
              <article
                className={
                  triggerActivated(trigger)
                    ? "trigger-card trigger-card--active"
                    : "trigger-card"
                }
                key={trigger.id}
              >
                <Badge tone={triggerActivated(trigger) ? "warn" : "good"}>
                  {triggerActivated(trigger) ? "triggered" : "below trigger"}
                </Badge>
                <strong>{trigger.name}</strong>
                <span>
                  {trigger.observed} observed / {trigger.threshold} threshold
                </span>
                <small>{trigger.source}</small>
              </article>
            ))}
          </div>
          <IssueSummary issues={stormValidation} />
        </WorkflowPanel>
        <WorkflowPanel
          title="Storm action board"
          eyebrow={`${stormPlan.phase} phase`}
        >
          <div className="storm-actions">
            {stormPlan.actions
              .filter((action) => action.phase === stormPlan.phase)
              .map((action) => (
                <label key={action.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(action.completedAt)}
                    onChange={() => completeStormAction(action.id)}
                  />
                  <div>
                    <strong>{action.title}</strong>
                    <span>
                      {action.area} · {action.owner} · due{" "}
                      {new Date(action.dueAt).toLocaleString()}
                    </span>
                  </div>
                  {action.required && (
                    <Badge tone={action.completedAt ? "good" : "warn"}>
                      required
                    </Badge>
                  )}
                </label>
              ))}
          </div>
          <div className="customer-notice">
            <span>Customer notice</span>
            <p>{stormPlan.customerNotice}</p>
          </div>
        </WorkflowPanel>
      </div>
      <div className="workflow-page-grid">
        <WorkflowPanel
          title="Pump-out service route"
          eyebrow="Sanitary service queue"
          actions={
            <Badge tone={pumpoutRoute.capacityWarning ? "bad" : "good"}>
              {pumpoutRoute.estimatedGallons} gal planned
            </Badge>
          }
        >
          <div className="workflow-detail-grid">
            <div>
              <span>Operator</span>
              <strong>{pumpoutRoute.operator}</strong>
            </div>
            <div>
              <span>Service date</span>
              <strong>{pumpoutRoute.serviceDate}</strong>
            </div>
            <div>
              <span>Route stops</span>
              <strong>{pumpoutRoute.requests.length}</strong>
            </div>
            <div>
              <span>Estimated duration</span>
              <strong>{pumpoutRoute.estimatedMinutes} min</strong>
            </div>
          </div>
          <div className="pumpout-route">
            {pumpoutRoute.requests.map((request) => (
              <article key={request.id}>
                <output>{request.routeOrder}</output>
                <div>
                  <strong>
                    {request.location} · {request.vesselName}
                  </strong>
                  <span>
                    {request.estimatedGallons} gal · {request.deckFitting}{" "}
                    fitting
                    {request.adapterRequired ? " · adapter needed" : ""}
                  </span>
                  <small>
                    Window{" "}
                    {new Date(request.requestedWindowStart).toLocaleTimeString(
                      [],
                      { hour: "2-digit", minute: "2-digit" },
                    )}
                    –
                    {new Date(request.requestedWindowEnd).toLocaleTimeString(
                      [],
                      { hour: "2-digit", minute: "2-digit" },
                    )}
                  </small>
                </div>
                <Badge
                  tone={
                    request.priority === "overflow-risk"
                      ? "bad"
                      : request.priority === "same-day"
                        ? "warn"
                        : "neutral"
                  }
                >
                  {request.priority}
                </Badge>
              </article>
            ))}
          </div>
        </WorkflowPanel>
        <WorkflowPanel title="Disposal accountability" eyebrow="Route controls">
          <div className="route-capacity">
            <span>Cart capacity planned</span>
            <strong>{pumpoutRoute.estimatedGallons} / 100 gal</strong>
            <div>
              <span
                style={{
                  width: `${Math.min(100, pumpoutRoute.estimatedGallons)}%`,
                }}
              />
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>Overflow-risk stops</dt>
              <dd>
                {
                  pumpoutRoute.requests.filter(
                    (request) => request.priority === "overflow-risk",
                  ).length
                }
              </dd>
            </div>
            <div>
              <dt>Adapters required</dt>
              <dd>
                {
                  pumpoutRoute.requests.filter(
                    (request) => request.adapterRequired,
                  ).length
                }
              </dd>
            </div>
            <div>
              <dt>Unattended boardings</dt>
              <dd>
                {
                  pumpoutRoute.requests.filter(
                    (request) => !request.customerPresent,
                  ).length
                }
              </dd>
            </div>
          </dl>
          <p className="workflow-description">
            Actual gallons and the sanitary disposal log reference are required
            before each service can be closed.
          </p>
        </WorkflowPanel>
      </div>
    </>
  );
}
