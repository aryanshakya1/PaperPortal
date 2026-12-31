"use client";

import { useCallback, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PendulumParameters } from "@/lib/physics/pendulum";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";
import { WORLD_STYLE_MAP, type ComparisonWorldId } from "@/lib/discovery/comparison";
import {
  buildPendulumWorldScenarios,
  computePendulumComparisonResults,
  evaluatePendulumComparisonAtTime,
  generatePendulumInsights,
  type PendulumScenario,
} from "@/lib/discovery/pendulum-comparison";
import { useSimulationClock } from "@/hooks/useSimulationClock";

interface PendulumCompareWorkspaceProps {
  readonly baseParameters: PendulumParameters;
  readonly activeDiscovery?: {
    readonly title: string;
    readonly observation: string;
    readonly assumptionNote?: string;
    readonly scenarios: readonly PendulumScenario[];
  } | null;
  readonly onClearDiscovery?: () => void;
}

const DEFAULT_WORLDS: readonly ComparisonWorldId[] = ["earth", "moon", "mars", "jupiter"];

export function PendulumCompareWorkspace({
  baseParameters,
  activeDiscovery = null,
  onClearDiscovery,
}: PendulumCompareWorkspaceProps) {
  const [selectedWorlds, setSelectedWorlds] = useState<readonly ComparisonWorldId[]>(DEFAULT_WORLDS);
  const [status, setStatus] = useState<PlaybackStatus>("ready");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const scenarios = useMemo<PendulumScenario[]>(() => {
    if (activeDiscovery) return [...activeDiscovery.scenarios];
    return buildPendulumWorldScenarios(baseParameters, selectedWorlds);
  }, [activeDiscovery, baseParameters, selectedWorlds]);

  const { results, sharedDuration } = useMemo(
    () => computePendulumComparisonResults(scenarios, 3),
    [scenarios]
  );

  const insights = useMemo(() => generatePendulumInsights(results), [results]);

  const scenarioKey = useMemo(
    () =>
      scenarios
        .map(
          (s) =>
            `${s.id}:${s.parameters.length}:${s.parameters.releaseAngle}:${s.parameters.gravity}:${s.parameters.mass}`
        )
        .join("|"),
    [scenarios]
  );

  const [activeKey, setActiveKey] = useState(scenarioKey);
  if (activeKey !== scenarioKey) {
    setActiveKey(scenarioKey);
    setElapsedTime(0);
    setStatus("ready");
  }

  const effectiveElapsed = Math.min(elapsedTime, sharedDuration);

  const handleTick = useCallback(
    (nextTime: number) => {
      setElapsedTime(nextTime);
      if (nextTime >= sharedDuration && sharedDuration > 0) {
        setStatus("completed");
      }
    },
    [sharedDuration]
  );

  const handleVisibilityPause = useCallback(() => {
    setStatus("paused");
  }, []);

  useSimulationClock({
    status,
    elapsedTime: effectiveElapsed,
    timeOfFlight: sharedDuration,
    playbackSpeed: speed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  const snapshots = useMemo(
    () => evaluatePendulumComparisonAtTime(results, effectiveElapsed),
    [results, effectiveElapsed]
  );

  const toggleWorld = (world: ComparisonWorldId) => {
    setStatus("ready");
    setElapsedTime(0);
    setSelectedWorlds((prev) => {
      if (prev.includes(world)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== world);
      }
      return [...prev, world];
    });
  };

  const handlePrimaryPlay = () => {
    if (sharedDuration <= 0) {
      setElapsedTime(0);
      setStatus("completed");
      return;
    }
    if (status === "running") {
      setStatus("paused");
    } else if (status === "paused") {
      setStatus("running");
    } else {
      setElapsedTime(0);
      setStatus("running");
    }
  };

  const progressPct = sharedDuration > 0 ? Math.min(100, (effectiveElapsed / sharedDuration) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {/* Discovery banner */}
      {activeDiscovery && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-[14px] border border-blue-200 bg-[var(--accent-soft)] px-4 py-3 text-xs text-blue-950">
          <div className="flex gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">Discovery: {activeDiscovery.title}</p>
                {activeDiscovery.assumptionNote && (
                  <span className="rounded-full border border-blue-300 bg-white/80 px-2 py-0.5 text-[10px] font-medium text-blue-900">
                    {activeDiscovery.assumptionNote}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-blue-900">{activeDiscovery.observation}</p>
            </div>
          </div>
          {onClearDiscovery && (
            <button
              type="button"
              onClick={onClearDiscovery}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-900 hover:bg-blue-50"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Back to worlds
            </button>
          )}
        </div>
      )}

      {/* World selector */}
      {!activeDiscovery && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Worlds to compare">
            {(["earth", "moon", "mars", "jupiter", "custom"] as const).map((worldId) => {
              const style = WORLD_STYLE_MAP[worldId];
              const active = selectedWorlds.includes(worldId);
              return (
                <button
                  key={worldId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleWorld(worldId)}
                  className={`inline-flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--text-primary)] shadow-xs"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] opacity-75 hover:opacity-100"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: style.color }}
                    aria-hidden="true"
                  />
                  <span>{style.label}</span>
                </button>
              );
            })}
          </div>
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
            Shared physical clock
          </span>
        </div>
      )}

      {/* Synchronized mini pendulum grid (2×2 even on mobile for simultaneous observation) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {results.map((r) => {
          const snap = snapshots[r.scenario.id];
          const theta = snap?.angleRad ?? 0;
          const pivotX = 130;
          const pivotY = 26;
          const lenPx = 92;
          const bobX = pivotX + lenPx * Math.sin(theta);
          const bobY = pivotY + lenPx * Math.cos(theta);

          return (
            <div
              key={r.scenario.id}
              className="overflow-hidden rounded-[14px] border border-[#1E2D45] bg-[#0B1220] shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#1E2D45] bg-[#0F1A2E] px-2.5 py-1.5 text-[10.5px] sm:px-3.5 sm:py-2 sm:text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full sm:h-2.5 sm:w-2.5"
                    style={{ backgroundColor: r.scenario.color }}
                    aria-hidden="true"
                  />
                  {r.scenario.name}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[10px] text-slate-300 sm:text-[11px]">
                  {formatScientific(r.scenario.parameters.gravity)} m/s²
                </span>
              </div>

              <svg
                viewBox="0 0 260 146"
                className="block h-[108px] w-full select-none sm:h-[146px]"
                role="img"
                aria-label={`${r.scenario.name} pendulum at ${formatScientific(snap?.angleDeg ?? 0, 1)} degrees.`}
              >
                <line x1={pivotX - 42} y1={pivotY} x2={pivotX + 42} y2={pivotY} stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                <line x1={pivotX} y1={pivotY} x2={pivotX} y2={pivotY + lenPx + 10} stroke="rgba(148,163,184,0.28)" strokeWidth="1" strokeDasharray="4 4" />
                <line x1={pivotX} y1={pivotY} x2={bobX} y2={bobY} stroke="#E2E8F0" strokeWidth="2" />
                <circle cx={pivotX} cy={pivotY} r="3.5" fill="#F8FAFC" stroke={r.scenario.color} strokeWidth="1.5" />
                <circle cx={bobX} cy={bobY} r="10.5" fill={r.scenario.color} stroke="#FFFFFF" strokeWidth="1.5" />
              </svg>

              <div className="grid grid-cols-3 gap-1 border-t border-[#1E2D45] bg-[#0F1A2E]/70 px-2 py-1.5 font-[family-name:var(--font-mono)] text-[10px] tabular-nums text-slate-200 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase text-slate-400">Period</span>
                  {formatScientific(r.predictions.nonlinearPeriod, 3)} s
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-400">Angle</span>
                  {formatScientific(snap?.angleDeg ?? 0, 1)}°
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-400">Cycles</span>
                  {snap?.completedCycles ?? 0}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shared playback controls */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="pendulum-compare-timeline" className="font-medium text-[var(--text-primary)]">
              Shared physical time
            </label>
            <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">{formatScientific(effectiveElapsed)} s</strong> /{" "}
              {formatScientific(sharedDuration)} s ({progressPct.toFixed(0)}%)
            </span>
          </div>
          <input
            id="pendulum-compare-timeline"
            type="range"
            min={0}
            max={sharedDuration <= 0 ? 1 : sharedDuration}
            step={sharedDuration <= 0 ? 1 : Math.max(sharedDuration / 500, 0.005)}
            value={sharedDuration <= 0 ? 0 : effectiveElapsed}
            disabled={sharedDuration <= 0}
            onChange={(e) => {
              const t = Number(e.target.value);
              setElapsedTime(t);
              setStatus(sharedDuration <= 0 || t >= sharedDuration ? "completed" : t === 0 ? "ready" : "paused");
            }}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] disabled:opacity-50"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrimaryPlay}
              disabled={sharedDuration <= 0 && status === "ready"}
              className="min-w-[116px]"
            >
              {status === "running" ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Pause
                </>
              ) : status === "paused" ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Resume
                </>
              ) : status === "completed" ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Replay all
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Release all
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setElapsedTime(0);
                setStatus("ready");
              }}
              disabled={status === "ready" && effectiveElapsed === 0}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>

          <div role="group" aria-label="Comparison speed" className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-0.5">
            {PLAYBACK_SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === speed}
                onClick={() => setSpeed(s)}
                className={`rounded-md px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium tabular-nums ${
                  s === speed ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs" : "text-[var(--text-secondary)]"
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Deterministic observations */}
      {insights.length > 0 && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            Key observations
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
            {insights.map((insight) => (
              <li key={insight.id} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span>{insight.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Comparative measurement table */}
      <div className="overflow-x-auto rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-2.5">Scenario</th>
              <th className="px-4 py-2.5">Length</th>
              <th className="px-4 py-2.5">Mass</th>
              <th className="px-4 py-2.5">Period (T)</th>
              <th className="px-4 py-2.5">Max tension</th>
              <th className="px-4 py-2.5">Energy (E₀)</th>
              <th className="px-4 py-2.5">Approx err</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-[family-name:var(--font-mono)] tabular-nums">
            {results.map((r) => (
              <tr key={r.scenario.id} className="text-[var(--text-primary)]">
                <td className="px-4 py-2.5 font-[family-name:var(--font-sans)] font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.scenario.color }} aria-hidden="true" />
                    {r.scenario.name}
                  </span>
                </td>
                <td className="px-4 py-2.5">{formatScientific(r.scenario.parameters.length)} m</td>
                <td className="px-4 py-2.5">{formatScientific(r.scenario.parameters.mass)} kg</td>
                <td className="px-4 py-2.5 font-semibold">{formatScientific(r.predictions.nonlinearPeriod, 3)} s</td>
                <td className="px-4 py-2.5">{formatScientific(r.predictions.maxTension)} N</td>
                <td className="px-4 py-2.5">{formatScientific(r.predictions.initialEnergy, 3)} J</td>
                <td className="px-4 py-2.5">{formatScientific(r.predictions.approximationErrorPercent)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
