"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  PREVIEW_CONTROL_LIMITS,
  calculateProjectileState,
  calculateProjectileSummary,
  degreesToRadians,
  sampleProjectileTrajectory,
  type ProjectileParameters,
} from "@/lib/physics";
import {
  calculateProjectileViewport,
  computeNiceTicks,
  formatTickValue,
  worldToScreen,
} from "@/lib/visualization/coordinates";

const SVG_WIDTH = 560;
const SVG_HEIGHT = 290;
const VIEWPORT_PADDING = { top: 32, right: 28, bottom: 42, left: 50 } as const;

type SimStatus = "ready" | "running" | "landed";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProjectilePreview() {
  const [angleDeg, setAngleDeg] = useState<number>(DEFAULT_PROJECTILE_PARAMETERS.launchAngle);
  const [velocity, setVelocity] = useState<number>(DEFAULT_PROJECTILE_PARAMETERS.initialVelocity);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [status, setStatus] = useState<SimStatus>("ready");

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      startTimeRef.current = null;
    };
  }, []);

  const parameters = useMemo<ProjectileParameters>(
    () => ({
      initialVelocity: velocity,
      launchAngle: angleDeg,
      initialHeight: DEFAULT_PROJECTILE_PARAMETERS.initialHeight,
      gravity: DEFAULT_PROJECTILE_PARAMETERS.gravity,
      mass: DEFAULT_PROJECTILE_PARAMETERS.mass,
    }),
    [velocity, angleDeg]
  );

  const summary = useMemo(() => calculateProjectileSummary(parameters), [parameters]);

  const viewport = useMemo(
    () =>
      calculateProjectileViewport(parameters, summary, {
        width: SVG_WIDTH,
        height: SVG_HEIGHT,
        padding: VIEWPORT_PADDING,
        headroomRatio: 0.14,
      }),
    [parameters, summary]
  );

  const xTickData = useMemo(() => computeNiceTicks(viewport.worldMaxX, 6), [viewport.worldMaxX]);
  const yTickData = useMemo(() => computeNiceTicks(viewport.worldMaxY, 5), [viewport.worldMaxY]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  const handleLaunch = useCallback(() => {
    stopAnimation();

    if (prefersReducedMotion()) {
      setElapsedTime(summary.timeOfFlight);
      setStatus("landed");
      return;
    }

    setElapsedTime(0);
    setStatus("running");
    const flightDurationMs = Math.max(summary.timeOfFlight * 1000, 1);

    const step = (timestamp: number) => {
      if (!mountedRef.current) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = timestamp;
      }

      const elapsedMs = timestamp - startTimeRef.current;
      const nextTime = Math.min(elapsedMs / 1000, summary.timeOfFlight);
      setElapsedTime(nextTime);

      if (elapsedMs >= flightDurationMs) {
        rafRef.current = null;
        startTimeRef.current = null;
        setStatus("landed");
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [summary.timeOfFlight, stopAnimation]);

  const handleReset = useCallback(() => {
    stopAnimation();
    setElapsedTime(0);
    setStatus("ready");
  }, [stopAnimation]);

  const handleAngleChange = (value: number) => {
    stopAnimation();
    setAngleDeg(value);
    setElapsedTime(0);
    setStatus("ready");
  };

  const handleVelocityChange = (value: number) => {
    stopAnimation();
    setVelocity(value);
    setElapsedTime(0);
    setStatus("ready");
  };

  const predictedPath = useMemo(() => {
    const samples = sampleProjectileTrajectory(parameters, 96);
    return samples
      .map((state, idx) => {
        const pt = worldToScreen(state.position, viewport);
        return `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      })
      .join(" ");
  }, [parameters, viewport]);

  const trailPath = useMemo(() => {
    if (elapsedTime <= 0.001) return "";
    const samples = sampleProjectileTrajectory(parameters, 64, { maxTime: elapsedTime });
    return samples
      .map((state, idx) => {
        const pt = worldToScreen(state.position, viewport);
        return `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      })
      .join(" ");
  }, [parameters, elapsedTime, viewport]);

  const currentState = useMemo(
    () => calculateProjectileState(parameters, elapsedTime),
    [parameters, elapsedTime]
  );

  const originPt = worldToScreen({ x: 0, y: 0 }, viewport);
  const landingPt = worldToScreen({ x: summary.horizontalRange, y: 0 }, viewport);
  const apexPt = worldToScreen(summary.apex, viewport);
  const projPt = worldToScreen(currentState.position, viewport);

  // True-scale angle arc & velocity direction vector around origin
  const rad = degreesToRadians(angleDeg);
  const arcRadius = Math.min(34, Math.max(22, (landingPt.x - originPt.x) * 0.24));
  const arcEndX = originPt.x + Math.cos(rad) * arcRadius;
  const arcEndY = originPt.y - Math.sin(rad) * arcRadius;

  const angleLabelRadius = arcRadius + 16;
  const angleLabelX = originPt.x + Math.cos(rad / 2) * angleLabelRadius;
  const angleLabelY = Math.min(originPt.y - 6, originPt.y - Math.sin(rad / 2) * angleLabelRadius);

  const vectorLen =
    28 +
    ((velocity - PREVIEW_CONTROL_LIMITS.minVelocity) /
      (PREVIEW_CONTROL_LIMITS.maxVelocity - PREVIEW_CONTROL_LIMITS.minVelocity)) *
      30;
  const vecEndX = originPt.x + Math.cos(rad) * vectorLen;
  const vecEndY = originPt.y - Math.sin(rad) * vectorLen;

  // Ensure the apex label clears both the top plot border and the launch angle label.
  const apexLabelX = Math.max(
    VIEWPORT_PADDING.left + 38,
    Math.min(SVG_WIDTH - VIEWPORT_PADDING.right - 38, apexPt.x)
  );
  const apexLabelY = Math.min(originPt.y - 26, Math.max(VIEWPORT_PADDING.top - 8, apexPt.y - 10));

  const groundY = originPt.y;
  const rightEdgeX = SVG_WIDTH - VIEWPORT_PADDING.right;
  const topEdgeY = VIEWPORT_PADDING.top;

  return (
    <section
      id="simulation-preview"
      aria-label="Interactive projectile motion preview"
      className="scroll-mt-24 overflow-hidden rounded-[18px] border border-[#1E2D45] bg-[var(--sim-bg)] shadow-[0_20px_50px_-24px_rgba(15,23,42,0.45)]"
    >
      {/* Top instrument bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "running"
                ? "bg-[var(--projectile)]"
                : status === "landed"
                ? "bg-[var(--success)]"
                : "bg-[#38BDF8]"
            }`}
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-wide text-slate-200">
            PROJECTILE PREVIEW
          </span>
          <span className="rounded bg-[#17253F] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-wider text-sky-300">
            Interactive
          </span>
        </div>
        <span className="font-[family-name:var(--font-mono)] text-[11px] text-slate-400">
          True scale 1:1 · g = {parameters.gravity.toFixed(2)} m/s²
        </span>
      </div>

      {/* Simulation canvas (SVG) */}
      <div className="relative px-2 pt-2 sm:px-3 sm:pt-3">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`Projectile motion simulation at true scale with launch angle ${angleDeg} degrees, initial velocity ${velocity} metres per second, predicted range ${summary.horizontalRange.toFixed(2)} metres, and maximum height ${summary.maximumHeight.toFixed(2)} metres.`}
        >
          {/* Coordinate grid */}
          <g stroke="rgba(148, 163, 184, 0.13)" strokeWidth="1">
            {yTickData.ticks.map((tick) => {
              const y = worldToScreen({ x: 0, y: tick }, viewport).y;
              if (y < topEdgeY - 2) return null;
              return (
                <line
                  key={`gy-${tick}`}
                  x1={VIEWPORT_PADDING.left}
                  y1={y}
                  x2={rightEdgeX}
                  y2={y}
                />
              );
            })}
            {xTickData.ticks.map((tick) => {
              const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
              if (x > rightEdgeX + 2) return null;
              return (
                <line
                  key={`gx-${tick}`}
                  x1={x}
                  y1={topEdgeY}
                  x2={x}
                  y2={groundY}
                />
              );
            })}
          </g>

          {/* Axis ticks & labels */}
          <g
            fill="#94A3B8"
            fontSize="11"
            fontFamily="var(--font-mono)"
            className="tabular-nums"
          >
            {yTickData.ticks.map((tick) => {
              const y = worldToScreen({ x: 0, y: tick }, viewport).y;
              if (y < topEdgeY - 2) return null;
              return (
                <text
                  key={`ly-${tick}`}
                  x={VIEWPORT_PADDING.left - 8}
                  y={y + 4}
                  textAnchor="end"
                >
                  {formatTickValue(tick, yTickData.step)}
                </text>
              );
            })}
            {xTickData.ticks.map((tick) => {
              const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
              if (x > rightEdgeX + 2) return null;
              return (
                <text
                  key={`lx-${tick}`}
                  x={x}
                  y={groundY + 18}
                  textAnchor="middle"
                >
                  {formatTickValue(tick, xTickData.step)}
                </text>
              );
            })}
            <text
              x={rightEdgeX}
              y={groundY + 34}
              textAnchor="end"
              fill="#64748B"
              fontSize="11"
            >
              distance (m)
            </text>
            <text
              x={VIEWPORT_PADDING.left}
              y={topEdgeY - 12}
              textAnchor="start"
              fill="#64748B"
              fontSize="11"
            >
              height (m)
            </text>
          </g>

          {/* Ground baseline */}
          <line
            x1={VIEWPORT_PADDING.left}
            y1={groundY}
            x2={rightEdgeX}
            y2={groundY}
            stroke="#475569"
            strokeWidth="1.75"
          />

          {/* Apex vertical indicator */}
          <line
            x1={apexPt.x}
            y1={apexPt.y}
            x2={apexPt.x}
            y2={groundY}
            stroke="rgba(45, 212, 191, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle cx={apexPt.x} cy={apexPt.y} r="3" fill="#2DD4BF" />
          <text
            x={apexLabelX}
            y={apexLabelY}
            textAnchor="middle"
            fill="#5EEAD4"
            fontSize="11"
            fontFamily="var(--font-mono)"
          >
            H {summary.maximumHeight.toFixed(2)} m
          </text>

          {/* Dotted predicted trajectory */}
          <path
            d={predictedPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="5 5"
            strokeOpacity="0.68"
          />

          {/* Solid active motion trail */}
          {trailPath && (
            <path
              d={trailPath}
              fill="none"
              stroke="#60A5FA"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Launch angle arc & label */}
          <path
            d={`M ${originPt.x + arcRadius} ${originPt.y} A ${arcRadius} ${arcRadius} 0 0 0 ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke="rgba(45, 212, 191, 0.8)"
            strokeWidth="1.5"
          />
          <text
            x={angleLabelX}
            y={angleLabelY}
            fill="#5EEAD4"
            fontSize="11"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
          >
            {angleDeg}°
          </text>

          {/* Launch velocity direction indicator */}
          {status === "ready" && (
            <g>
              <line
                x1={originPt.x}
                y1={originPt.y}
                x2={vecEndX}
                y2={vecEndY}
                stroke="#F97316"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.92"
              />
              <circle cx={vecEndX} cy={vecEndY} r="2.25" fill="#F97316" />
            </g>
          )}

          {/* Landing marker */}
          <circle
            cx={landingPt.x}
            cy={groundY}
            r="3.5"
            fill="#0B1220"
            stroke="#38BDF8"
            strokeWidth="1.75"
          />

          {/* Origin marker */}
          <circle
            cx={originPt.x}
            cy={originPt.y}
            r="3.5"
            fill="#94A3B8"
            stroke="#0B1220"
            strokeWidth="1.5"
          />

          {/* Projectile */}
          <circle
            cx={projPt.x}
            cy={projPt.y}
            r="11"
            fill="#F97316"
            fillOpacity="0.22"
          />
          <circle
            cx={projPt.x}
            cy={projPt.y}
            r="5.5"
            fill="#F97316"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* Live scientific readouts */}
      <div className="grid grid-cols-3 divide-x divide-[#1E2D45] border-y border-[#1E2D45] bg-[#0F1A2E]/75">
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] font-medium text-slate-400">Range</div>
          <div
            data-testid="metric-range"
            className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-white sm:text-base"
          >
            {summary.horizontalRange.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-400">m</span>
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] font-medium text-slate-400">Max height</div>
          <div
            data-testid="metric-height"
            className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-white sm:text-base"
          >
            {summary.maximumHeight.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-400">m</span>
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] font-medium text-slate-400">Flight time</div>
          <div
            data-testid="metric-time"
            className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-white sm:text-base"
          >
            {summary.timeOfFlight.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-400">s</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-4 p-4 sm:px-5 sm:py-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="preview-angle"
                className="text-xs font-medium text-slate-300"
              >
                Launch angle
              </label>
              <output
                htmlFor="preview-angle"
                className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-sky-300"
              >
                {angleDeg}°
              </output>
            </div>
            <input
              id="preview-angle"
              type="range"
              min={PREVIEW_CONTROL_LIMITS.minAngle}
              max={PREVIEW_CONTROL_LIMITS.maxAngle}
              step={PREVIEW_CONTROL_LIMITS.stepAngle}
              value={angleDeg}
              onChange={(e) => handleAngleChange(Number(e.target.value))}
              className="lab-slider"
              aria-label="Launch angle in degrees"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="preview-velocity"
                className="text-xs font-medium text-slate-300"
              >
                Initial velocity
              </label>
              <output
                htmlFor="preview-velocity"
                className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-sky-300"
              >
                {velocity} m/s
              </output>
            </div>
            <input
              id="preview-velocity"
              type="range"
              min={PREVIEW_CONTROL_LIMITS.minVelocity}
              max={PREVIEW_CONTROL_LIMITS.maxVelocity}
              step={PREVIEW_CONTROL_LIMITS.stepVelocity}
              value={velocity}
              onChange={(e) => handleVelocityChange(Number(e.target.value))}
              className="lab-slider"
              aria-label="Initial velocity in metres per second"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <Button
              variant="simPrimary"
              size="sm"
              onClick={handleLaunch}
              className="min-w-[108px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {status === "landed"
                ? "Replay"
                : status === "running"
                ? "Relaunch"
                : "Launch"}
            </Button>
            <Button
              variant="simSecondary"
              size="sm"
              onClick={handleReset}
              disabled={status === "ready" && elapsedTime === 0}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-slate-400">
              t = {elapsedTime.toFixed(2)} s · y₀ = 0 m
            </span>
            <Link
              href="/lab/projectile"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-[#17253F] hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Open full lab
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
