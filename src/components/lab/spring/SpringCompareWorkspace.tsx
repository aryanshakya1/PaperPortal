"use client";

import { useCallback, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { SpringParameters } from "@/lib/physics/spring";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";
import { formatEnergyPercent } from "@/lib/lab/spring-lab";
import { buildSpringPath } from "@/lib/visualization/spring-geometry";
import {
  buildFourRegimeScenarios,
  computeSpringComparisonResults,
  evaluateSpringComparisonAtTime,
  generateSpringComparisonInsights,
  type SpringScenario,
} from "@/lib/discovery/spring-comparison";
import { useSimulationClock } from "@/hooks/useSimulationClock";

interface SpringCompareWorkspaceProps {
  readonly baseParameters: SpringParameters;
  readonly activeDiscovery?: {
    readonly title: string;
    readonly observation: string;
    readonly scenarios: readonly SpringScenario[];
  } | null;
  readonly onClearDiscovery?: () => void;
}

export function SpringCompareWorkspace({
  baseParameters,
  activeDiscovery = null,
  onClearDiscovery,
}: SpringCompareWorkspaceProps) {
  const [status, setStatus] = useState<PlaybackStatus>("ready");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const scenarios = useMemo<SpringScenario[]>(() => {
    if (activeDiscovery) return [...activeDiscovery.scenarios];
    return buildFourRegimeScenarios(baseParameters);
  }, [activeDiscovery, baseParameters]);

  const { results, sharedDuration, sharedBound } = useMemo(
    () => computeSpringComparisonResults(scenarios),
    [scenarios]
  );

  const insights = useMemo(() => generateSpringComparisonInsights(results), [results]);

  const scenarioKey = useMemo(
    () =>
      scenarios
        .map(
          (s) =>
            `${s.id}:${s.parameters.mass}:${s.parameters.springConstant}:${s.parameters.initialDisplacement}:${s.parameters.initialVelocity}:${s.parameters.dampingCoefficient}`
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
      if (nextTime >= sharedDuration && sharedDuration > 0) setStatus("completed");
    },
    [sharedDuration]
  );

  const handleVisibilityPause = useCallback(() => setStatus("paused"), []);

  useSimulationClock({
    status,
    elapsedTime: effectiveElapsed,
    timeOfFlight: sharedDuration,
    playbackSpeed: speed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  const snapshots = useMemo(
    () => evaluateSpringComparisonAtTime(results, effectiveElapsed),
    [results, effectiveElapsed]
  );

  const progressPct = sharedDuration > 0 ? Math.min(100, (effectiveElapsed / sharedDuration) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {activeDiscovery && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-[14px] border border-blue-200 bg-[var(--accent-soft)] px-4 py-3 text-xs text-blue-950">
          <div className="flex gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <p className="font-semibold">Discovery: {activeDiscovery.title}</p>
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
              Back to regimes
            </button>
          )}
        </div>
      )}

      {/* Synchronized 2×2 mini spring grid (compact on mobile too) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {results.map((r) => {
          const snap = snapshots[r.scenario.id];
          const x = snap?.displacement ?? r.scenario.parameters.initialDisplacement;
          const eqX = 148;
          const halfSpan = 56;
          const scale = halfSpan / Math.max(0.25, sharedBound * 1.1);
          const blockW = 36;
          const blockH = 28;
          const trackY = 66;
          const centerX = eqX + x * scale;
          const leftX = centerX - blockW / 2;
          const springPath = buildSpringPath(18, leftX, trackY - blockH * 0.56, 8, 7);
          const hasDamper = r.scenario.parameters.dampingCoefficient > 0;

          return (
            <div
              key={r.scenario.id}
              className="overflow-hidden rounded-[14px] border border-[#1E2D45] bg-[#0B1220] shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#1E2D45] bg-[#0F1A2E] px-2.5 py-1.5 text-[10.5px] sm:px-3.5 sm:py-2 sm:text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <span className="h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5" style={{ backgroundColor: r.scenario.color }} aria-hidden="true" />
                  {r.scenario.name}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[10px] text-slate-300">
                  {r.scenario.subtitle}
                </span>
              </div>

              <svg
                viewBox="0 0 260 94"
                className="block h-[84px] w-full select-none sm:h-[96px]"
                role="img"
                aria-label={`${r.scenario.name} spring at ${formatScientific(x, 3)} m.`}
              >
                <line x1={18} y1={18} x2={18} y2={trackY + 14} stroke="#94A3B8" strokeWidth="3" />
                <line x1={18} y1={trackY + 4} x2={246} y2={trackY + 4} stroke="#475569" strokeWidth="2" />
                <line x1={eqX} y1={22} x2={eqX} y2={trackY + 16} stroke="rgba(45,212,191,0.45)" strokeWidth="1" strokeDasharray="3 3" />
                <path d={springPath} fill="none" stroke="#E2E8F0" strokeWidth="1.9" strokeLinejoin="round" />
                {hasDamper && (
                  <g>
                    <line x1={18} y1={trackY - 7} x2={leftX} y2={trackY - 7} stroke={r.scenario.color} strokeWidth="1.6" strokeDasharray="4 2" />
                    <rect x={42} y={trackY - 12} width={36} height={10} fill="rgba(15,23,42,0.85)" stroke={r.scenario.color} strokeWidth="1.5" />
                  </g>
                )}
                <rect x={leftX} y={trackY - blockH} width={blockW} height={blockH} rx={5} fill={r.scenario.color} stroke="#FFFFFF" strokeWidth="1.4" />
              </svg>

              <div className="grid grid-cols-2 gap-1 border-t border-[#1E2D45] bg-[#0F1A2E]/70 px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[10px] tabular-nums text-slate-200 sm:px-3.5 sm:py-2 sm:text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase text-slate-400">x(t)</span>
                  {formatScientific(x, 3)} m
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-slate-400">
                    E<sub>mech</sub>
                  </span>
                  {formatEnergyPercent(
                    snap?.energy.mechanical ?? r.predictions.initialEnergy,
                    r.predictions.initialEnergy
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shared playback bar */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="spring-compare-timeline" className="font-medium text-[var(--text-primary)]">
              Shared physical time
            </label>
            <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">{formatScientific(effectiveElapsed)} s</strong> /{" "}
              {formatScientific(sharedDuration)} s ({progressPct.toFixed(0)}%)
            </span>
          </div>
          <input
            id="spring-compare-timeline"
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
              onClick={() => {
                if (sharedDuration <= 0) return;
                if (status === "running") setStatus("paused");
                else if (status === "paused") setStatus("running");
                else {
                  setElapsedTime(0);
                  setStatus("running");
                }
              }}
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

      {/* Comparative scientific table */}
      <div className="overflow-x-auto rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-2.5">Scenario</th>
              <th className="px-4 py-2.5">c (N·s/m)</th>
              <th className="px-4 py-2.5">ζ</th>
              <th className="px-4 py-2.5">T₀ (s)</th>
              <th className="px-4 py-2.5">T<sub>d</sub> (s)</th>
              <th className="px-4 py-2.5">E<sub>0</sub> (J)</th>
              <th className="px-4 py-2.5">E<sub>mech</sub> (J)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-[family-name:var(--font-mono)] tabular-nums">
            {results.map((r) => {
              const snap = snapshots[r.scenario.id];
              return (
                <tr key={r.scenario.id} className="text-[var(--text-primary)]">
                  <td className="px-4 py-2.5 font-[family-name:var(--font-sans)] font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.scenario.color }} aria-hidden="true" />
                      {r.scenario.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{formatScientific(r.scenario.parameters.dampingCoefficient)}</td>
                  <td className="px-4 py-2.5">{formatScientific(r.predictions.dampingRatio)}</td>
                  <td className="px-4 py-2.5">{formatScientific(r.predictions.naturalPeriod, 3)}</td>
                  <td className="px-4 py-2.5">
                    {r.predictions.dampedPeriod !== null
                      ? formatScientific(r.predictions.dampedPeriod, 3)
                      : "None"}
                  </td>
                  <td className="px-4 py-2.5">{formatScientific(r.predictions.initialEnergy, 3)}</td>
                  <td className="px-4 py-2.5 font-semibold">
                    {formatScientific(snap?.energy.mechanical ?? r.predictions.initialEnergy, 3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
