"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ProjectileParameters } from "@/lib/physics";
import {
  computeNiceTicks,
  formatTickValue,
  worldToScreen,
} from "@/lib/visualization/coordinates";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";
import {
  WORLD_STYLE_MAP,
  buildPlanetaryScenarios,
  calculateSharedViewport,
  computeComparisonResults,
  evaluateComparisonAtTime,
  generateComparisonInsights,
  getLongestFlightTime,
  type ComparisonScenario,
  type ComparisonWorldId,
} from "@/lib/discovery/comparison";
import { useSimulationClock } from "@/hooks/useSimulationClock";

interface CompareWorldsWorkspaceProps {
  readonly baseParameters: ProjectileParameters;
  readonly activeDiscovery?: {
    readonly id?: string;
    readonly title: string;
    readonly observation: string;
    readonly assumesLevelGround?: boolean;
    readonly scenarios: readonly ComparisonScenario[];
  } | null;
  readonly onClearDiscovery?: () => void;
}

const MARKER_GLYPHS: Record<ComparisonScenario["marker"], string> = {
  circle: "●",
  square: "■",
  diamond: "◆",
  triangle: "▲",
};

function formatDiscoveryHeader(
  title: string,
  results: ReturnType<typeof computeComparisonResults>
): string {
  if (results.length === 0) return `DISCOVERY · ${title.toUpperCase()}`;
  const first = results[0].scenario.parameters;
  const sameV = results.every((r) => Math.abs(r.scenario.parameters.initialVelocity - first.initialVelocity) < 1e-6);
  const sameH = results.every((r) => Math.abs(r.scenario.parameters.initialHeight - first.initialHeight) < 1e-6);
  const sameAngle = results.every((r) => Math.abs(r.scenario.parameters.launchAngle - first.launchAngle) < 1e-6);
  const sameG = results.every((r) => Math.abs(r.scenario.parameters.gravity - first.gravity) < 1e-6);
  const sameM = results.every((r) => Math.abs(r.scenario.parameters.mass - first.mass) < 1e-6);

  const parts: string[] = [title.toUpperCase()];

  if (!sameAngle) {
    const angles = results.map((r) => `${formatScientific(r.scenario.parameters.launchAngle, 0)}°`);
    parts.push(angles.length <= 3 ? angles.join(" vs ") : `${angles[0]}–${angles[angles.length - 1]}`);
  }
  if (!sameM) {
    parts.push(results.map((r) => `${formatScientific(r.scenario.parameters.mass, 0)} kg`).join(" vs "));
  }
  if (!sameG) {
    parts.push(`g = ${results.map((r) => formatScientific(r.scenario.parameters.gravity)).join(" vs ")} m/s²`);
  }
  if (sameV) parts.push(`v₀ = ${formatScientific(first.initialVelocity, 1)} m/s`);
  if (sameAngle && sameM && sameG) parts.push(`θ = ${formatScientific(first.launchAngle, 0)}°`);
  if (sameH) parts.push(`h₀ = ${formatScientific(first.initialHeight, 1)} m`);

  return parts.join(" · ");
}

const DEFAULT_WORLDS: readonly ComparisonWorldId[] = ["earth", "moon", "mars", "jupiter"];

function renderMarker(
  marker: ComparisonScenario["marker"],
  x: number,
  y: number,
  color: string,
  landed: boolean
) {
  const fill = landed ? "#0B1220" : color;
  const stroke = landed ? color : "#FFFFFF";
  const sw = landed ? 2 : 1.5;

  switch (marker) {
    case "square":
      return <rect x={x - 4.5} y={y - 4.5} width={9} height={9} rx={1.5} fill={fill} stroke={stroke} strokeWidth={sw} />;
    case "diamond":
      return (
        <polygon
          points={`${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "triangle":
      return (
        <polygon
          points={`${x},${y - 6} ${x + 6},${y + 4.5} ${x - 6},${y + 4.5}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "circle":
    default:
      return <circle cx={x} cy={y} r={5} fill={fill} stroke={stroke} strokeWidth={sw} />;
  }
}

export function CompareWorldsWorkspace({
  baseParameters,
  activeDiscovery = null,
  onClearDiscovery,
}: CompareWorldsWorkspaceProps) {
  const [selectedWorlds, setSelectedWorlds] = useState<readonly ComparisonWorldId[]>(DEFAULT_WORLDS);
  const [status, setStatus] = useState<PlaybackStatus>("ready");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 760, height: 370 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = (w: number, h: number) => {
      const nw = Math.max(280, Math.round(w));
      const nh = Math.max(240, Math.round(h));
      setSize((prev) => (prev.width === nw && prev.height === nh ? prev : { width: nw, height: nh }));
    };
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) update(rect.width, rect.height);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scenarios = useMemo<ComparisonScenario[]>(() => {
    if (activeDiscovery) return [...activeDiscovery.scenarios];
    return buildPlanetaryScenarios(baseParameters, selectedWorlds);
  }, [activeDiscovery, baseParameters, selectedWorlds]);

  const results = useMemo(() => computeComparisonResults(scenarios, 120), [scenarios]);
  const longestFlight = useMemo(() => getLongestFlightTime(results), [results]);
  const insights = useMemo(() => generateComparisonInsights(results), [results]);

  // Reset shared clock smoothly when scenario composition or base parameters change
  const scenarioKey = useMemo(
    () =>
      scenarios
        .map(
          (s) =>
            `${s.id}:${s.parameters.initialVelocity}:${s.parameters.launchAngle}:${s.parameters.initialHeight}:${s.parameters.gravity}:${s.parameters.mass}`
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

  const effectiveElapsed = Math.min(elapsedTime, longestFlight);
  const effectiveStatus: PlaybackStatus = status;

  const handleTick = useCallback(
    (nextTime: number) => {
      setElapsedTime(nextTime);
      if (nextTime >= longestFlight && longestFlight > 0) {
        setStatus("completed");
      }
    },
    [longestFlight]
  );

  const handleVisibilityPause = useCallback(() => {
    setStatus("paused");
  }, []);

  useSimulationClock({
    status: effectiveStatus,
    elapsedTime: effectiveElapsed,
    timeOfFlight: longestFlight,
    playbackSpeed: speed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  const snapshots = useMemo(
    () => evaluateComparisonAtTime(results, effectiveElapsed),
    [results, effectiveElapsed]
  );

  const isMobile = size.width < 520;

  // Adapt mobile canvas height to the active trajectories' natural aspect ratio
  // while keeping shared 1:1 equal pixels-per-metre scaling inside calculateSharedViewport.
  const mobileCanvasHeight = useMemo(() => {
    let maxRange = 0;
    let maxHeight = 0;
    for (const r of results) {
      maxRange = Math.max(maxRange, r.summary.horizontalRange, r.summary.apex.x);
      maxHeight = Math.max(
        maxHeight,
        r.scenario.parameters.initialHeight,
        r.summary.maximumHeight,
        r.summary.apex.y
      );
    }
    const padX = 66;
    const padY = 72;
    const availW = Math.max(200, size.width - padX);
    if (maxRange <= 0 && maxHeight <= 0) return 220;
    if (maxRange <= 0) return 285;
    const ratio = (maxHeight * 1.14) / (maxRange * 1.14);
    const idealPlotH = availW * ratio;
    return Math.round(Math.min(300, Math.max(205, idealPlotH + padY)));
  }, [results, size.width]);

  const padding = useMemo(
    () => ({
      top: 32,
      right: isMobile ? 22 : 30,
      bottom: isMobile ? 40 : 44,
      left: isMobile ? 44 : 54,
    }),
    [isMobile]
  );

  const effectiveHeight = isMobile ? mobileCanvasHeight : size.height;

  const viewport = useMemo(
    () => calculateSharedViewport(results, size.width, effectiveHeight, padding, 0.14),
    [results, size.width, effectiveHeight, padding]
  );

  const xTicks = useMemo(
    () => computeNiceTicks(viewport.worldMaxX, isMobile ? 4 : 6),
    [viewport.worldMaxX, isMobile]
  );
  const yTicks = useMemo(
    () => computeNiceTicks(viewport.worldMaxY, isMobile ? 4 : 5),
    [viewport.worldMaxY, isMobile]
  );

  const toggleWorld = (world: ComparisonWorldId) => {
    setStatus("ready");
    setElapsedTime(0);
    setSelectedWorlds((prev) => {
      if (prev.includes(world)) {
        if (prev.length === 1) return prev; // Keep at least one selected
        return prev.filter((id) => id !== world);
      }
      return [...prev, world];
    });
  };

  const handlePrimaryPlay = () => {
    if (longestFlight <= 0) {
      setElapsedTime(0);
      setStatus("completed");
      return;
    }
    if (effectiveStatus === "running") {
      setStatus("paused");
    } else if (effectiveStatus === "paused") {
      setStatus("running");
    } else {
      setElapsedTime(0);
      setStatus("running");
    }
  };

  const handleReset = () => {
    setElapsedTime(0);
    setStatus("ready");
  };

  const handleSeek = (t: number) => {
    setElapsedTime(t);
    setStatus(longestFlight <= 0 || t >= longestFlight ? "completed" : t === 0 ? "ready" : "paused");
  };

  const groundY = worldToScreen({ x: 0, y: 0 }, viewport).y;
  const plotLeft = padding.left;
  const plotRight = size.width - padding.right;
  const plotTop = padding.top;
  const progressPct = longestFlight > 0 ? Math.min(100, (effectiveElapsed / longestFlight) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {/* Discovery banner when a guided discovery preset is active */}
      {activeDiscovery && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-[14px] border border-blue-200 bg-[var(--accent-soft)] px-4 py-3 text-xs text-blue-950">
          <div className="flex gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">Discovery: {activeDiscovery.title}</p>
                {activeDiscovery.assumesLevelGround && (
                  <span className="rounded-full border border-blue-300 bg-white/80 px-2 py-0.5 text-[10px] font-medium text-blue-900">
                    Assumes level ground (h₀ = 0 m)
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

      {/* Active discovery scenario legend */}
      {activeDiscovery && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="list"
            aria-label="Discovery scenario legend"
          >
            {results.map((r) => (
              <span
                key={r.scenario.id}
                role="listitem"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] shadow-xs"
              >
                <span
                  aria-hidden="true"
                  className="text-[11px] leading-none"
                  style={{ color: r.scenario.color }}
                >
                  {MARKER_GLYPHS[r.scenario.marker]}
                </span>
                <span>{r.scenario.name}</span>
              </span>
            ))}
          </div>
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
            Shared 1:1 coordinate system
          </span>
        </div>
      )}

      {/* World toggles / legend */}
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
                  className={`inline-flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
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
            Shared 1:1 coordinate system
          </span>
        </div>
      )}

      {/* Shared dark scientific SVG canvas */}
      <div className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[#0B1220] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.5)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-2 text-[11px] font-[family-name:var(--font-mono)] text-slate-300">
          <span>
            {activeDiscovery
              ? formatDiscoveryHeader(activeDiscovery.title, results)
              : `COMPARE WORLDS · v₀ = ${formatScientific(baseParameters.initialVelocity, 1)} m/s · θ = ${formatScientific(baseParameters.launchAngle, 0)}° · h₀ = ${formatScientific(baseParameters.initialHeight, 1)} m`}
          </span>
          <span className="text-sky-300">True scale 1:1</span>
        </div>

        <div
          ref={containerRef}
          style={isMobile ? { height: `${mobileCanvasHeight}px` } : undefined}
          className="relative h-[220px] w-full sm:h-[350px] lg:h-[385px]"
        >
          <svg
            width={size.width}
            height={effectiveHeight}
            viewBox={`0 0 ${size.width} ${effectiveHeight}`}
            className="block h-full w-full select-none"
            role="img"
            aria-label={`Shared-scale comparison of ${results.map((r) => r.scenario.name).join(", ")} trajectories.`}
          >
            {/* Grid */}
            <g stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1">
              {yTicks.ticks.map((tick) => {
                const y = worldToScreen({ x: 0, y: tick }, viewport).y;
                if (y < plotTop - 2 || y > groundY + 1) return null;
                return <line key={`gy-${tick}`} x1={plotLeft} y1={y} x2={plotRight} y2={y} />;
              })}
              {xTicks.ticks.map((tick) => {
                const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
                if (x < plotLeft - 1 || x > plotRight + 2) return null;
                return <line key={`gx-${tick}`} x1={x} y1={plotTop} x2={x} y2={groundY} />;
              })}
            </g>

            {/* Ground line */}
            <line x1={plotLeft} y1={groundY} x2={plotRight} y2={groundY} stroke="#64748B" strokeWidth="1.75" />

            {/* Axes labels */}
            <g fill="#CBD5E1" fontSize={isMobile ? 11 : 12} fontFamily="var(--font-mono)" className="tabular-nums">
              {yTicks.ticks.map((tick) => {
                const y = worldToScreen({ x: 0, y: tick }, viewport).y;
                if (y < plotTop - 2 || y > groundY + 1) return null;
                return (
                  <text key={`ly-${tick}`} x={plotLeft - 8} y={y + 4} textAnchor="end">
                    {formatTickValue(tick, yTicks.step)}
                  </text>
                );
              })}
              {xTicks.ticks.map((tick) => {
                const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
                if (x < plotLeft - 1 || x > plotRight + 2) return null;
                return (
                  <text key={`lx-${tick}`} x={x} y={groundY + 19} textAnchor="middle">
                    {formatTickValue(tick, xTicks.step)}
                  </text>
                );
              })}
              <text x={plotRight} y={groundY + 35} textAnchor="end" fill="#94A3B8" fontSize={11}>
                distance (m)
              </text>
              <text x={plotLeft} y={plotTop - 12} textAnchor="start" fill="#94A3B8" fontSize={11}>
                height (m)
              </text>
            </g>

            {/* Trajectories */}
            {results.map((r) => {
              const d = r.trajectory
                .map((s, idx) => {
                  const pt = worldToScreen(s.position, viewport);
                  return `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
                })
                .join(" ");
              const landing = worldToScreen({ x: r.summary.horizontalRange, y: 0 }, viewport);

              return (
                <g key={r.scenario.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={r.scenario.color}
                    strokeWidth="2.4"
                    strokeDasharray={r.scenario.dashArray}
                    strokeOpacity="0.9"
                  />
                  {r.summary.timeOfFlight > 0 && (
                    <circle cx={landing.x} cy={groundY} r="3.5" fill="#0B1220" stroke={r.scenario.color} strokeWidth="1.75" />
                  )}
                </g>
              );
            })}

            {/* Animated projectiles at shared physical time */}
            {results.map((r) => {
              const snap = snapshots.find((s) => s.scenarioId === r.scenario.id);
              if (!snap) return null;
              const pt = worldToScreen(snap.state.position, viewport);
              return (
                <g key={`proj-${r.scenario.id}`}>
                  {renderMarker(r.scenario.marker, pt.x, pt.y, r.scenario.color, snap.landed)}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Synchronized comparison playback bar */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="compare-timeline" className="font-medium text-[var(--text-primary)]">
              Shared physical time
            </label>
            <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">{formatScientific(effectiveElapsed)} s</strong> / {formatScientific(longestFlight)} s ({progressPct.toFixed(0)}%)
            </span>
          </div>
          <input
            id="compare-timeline"
            type="range"
            min={0}
            max={longestFlight <= 0 ? 1 : longestFlight}
            step={longestFlight <= 0 ? 1 : Math.max(longestFlight / 500, 0.005)}
            value={longestFlight <= 0 ? 0 : effectiveElapsed}
            disabled={longestFlight <= 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] disabled:opacity-50"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrimaryPlay}
              disabled={longestFlight <= 0 && effectiveStatus === "ready"}
              className="min-w-[112px]"
            >
              {effectiveStatus === "running" ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Pause
                </>
              ) : effectiveStatus === "paused" ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Resume
                </>
              ) : effectiveStatus === "completed" ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Relaunch
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Launch all
                </>
              )}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleReset} disabled={effectiveStatus === "ready" && effectiveElapsed === 0}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>

          <div role="group" aria-label="Comparison playback speed" className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-0.5">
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

      {/* Deterministic scientific insights */}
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
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-2.5">Scenario</th>
              <th className="px-4 py-2.5">Gravity</th>
              <th className="px-4 py-2.5">Range</th>
              <th className="px-4 py-2.5">Max height</th>
              <th className="px-4 py-2.5">Flight time</th>
              <th className="px-4 py-2.5">Impact speed</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-[family-name:var(--font-mono)] tabular-nums">
            {results.map((r) => {
              const snap = snapshots.find((s) => s.scenarioId === r.scenario.id);
              const isLanded = Boolean(snap?.landed);
              return (
                <tr key={r.scenario.id} className="text-[var(--text-primary)]">
                  <td className="px-4 py-2.5 font-[family-name:var(--font-sans)] font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.scenario.color }} aria-hidden="true" />
                      {r.scenario.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{formatScientific(r.scenario.parameters.gravity)} m/s²</td>
                  <td className="px-4 py-2.5 font-semibold">{formatScientific(r.summary.horizontalRange)} m</td>
                  <td className="px-4 py-2.5">{formatScientific(r.summary.maximumHeight)} m</td>
                  <td className="px-4 py-2.5">{formatScientific(r.summary.timeOfFlight)} s</td>
                  <td className="px-4 py-2.5">{formatScientific(r.summary.impactSpeed)} m/s</td>
                  <td className="px-4 py-2.5 font-[family-name:var(--font-sans)]">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        effectiveStatus === "ready"
                          ? "bg-slate-100 text-slate-600"
                          : isLanded
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-sky-50 text-sky-800"
                      }`}
                    >
                      {effectiveStatus === "ready" ? "Ready" : isLanded ? "Landed" : "In flight"}
                    </span>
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
