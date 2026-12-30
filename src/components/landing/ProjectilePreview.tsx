"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PROJECTILE_DEFAULTS,
  PROJECTILE_LIMITS,
  calculateProjectileMetrics,
  degreesToRadians,
  getNiceAxisMax,
  getProjectilePositionAtTime,
  sampleTrajectory,
} from "@/lib/physics/projectile-preview";

const SVG_WIDTH = 560;
const SVG_HEIGHT = 290;
const MARGIN = { top: 28, right: 26, bottom: 38, left: 46 };
const PLOT_W = SVG_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = SVG_HEIGHT - MARGIN.top - MARGIN.bottom;

type SimStatus = "ready" | "running" | "landed";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ProjectilePreview() {
  const [angleDeg, setAngleDeg] = useState<number>(PROJECTILE_DEFAULTS.angleDeg);
  const [velocity, setVelocity] = useState<number>(PROJECTILE_DEFAULTS.velocity);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [status, setStatus] = useState<SimStatus>("ready");

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const params = useMemo(
    () => ({
      velocity,
      angleDeg,
      gravity: PROJECTILE_DEFAULTS.gravity,
    }),
    [velocity, angleDeg]
  );

  const metrics = useMemo(() => calculateProjectileMetrics(params), [params]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  const handleLaunch = useCallback(() => {
    stopAnimation();

    if (prefersReducedMotion()) {
      setElapsedTime(metrics.flightTime);
      setStatus("landed");
      return;
    }

    setElapsedTime(0);
    setStatus("running");
    const flightDurationMs = Math.max(metrics.flightTime * 1000, 1);

    const step = (timestamp: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = timestamp;
      }

      const elapsedMs = timestamp - startTimeRef.current;
      const nextTime = Math.min(elapsedMs / 1000, metrics.flightTime);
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
  }, [metrics.flightTime, stopAnimation]);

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

  // Auto-fit clean coordinate bounds with generous headroom
  const xAxisMax = useMemo(
    () => Math.max(getNiceAxisMax(metrics.range * 1.1), 4),
    [metrics.range]
  );
  const yAxisMax = useMemo(
    () => Math.max(getNiceAxisMax(metrics.maxHeight * 1.24), 1),
    [metrics.maxHeight]
  );

  const toSvgX = useCallback(
    (x: number) => MARGIN.left + (x / xAxisMax) * PLOT_W,
    [xAxisMax]
  );
  const toSvgY = useCallback(
    (y: number) => MARGIN.top + PLOT_H - (y / yAxisMax) * PLOT_H,
    [yAxisMax]
  );

  const predictedPath = useMemo(() => {
    const pts = sampleTrajectory(params, 72);
    return pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toSvgX(p.x).toFixed(2)} ${toSvgY(p.y).toFixed(2)}`)
      .join(" ");
  }, [params, toSvgX, toSvgY]);

  const trailPath = useMemo(() => {
    if (elapsedTime <= 0.001) return "";
    const pts = sampleTrajectory(params, 56, elapsedTime);
    return pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toSvgX(p.x).toFixed(2)} ${toSvgY(p.y).toFixed(2)}`)
      .join(" ");
  }, [params, elapsedTime, toSvgX, toSvgY]);

  const currentPos = useMemo(
    () => getProjectilePositionAtTime(params, elapsedTime),
    [params, elapsedTime]
  );

  const projSvgX = toSvgX(currentPos.x);
  const projSvgY = toSvgY(currentPos.y);
  const originX = toSvgX(0);
  const originY = toSvgY(0);
  const landingSvgX = toSvgX(metrics.range);
  const apexSvgX = toSvgX(metrics.range / 2);
  const apexSvgY = toSvgY(metrics.maxHeight);

  // Angle arc geometry around origin in SVG coordinates
  const rad = degreesToRadians(angleDeg);
  const arcRadius = 38;
  const arcEndX = originX + Math.cos(rad) * arcRadius;
  const arcEndY = originY - Math.sin(rad) * arcRadius;

  // Initial velocity indicator vector in SVG space
  const vectorLen = 30 + ((velocity - PROJECTILE_LIMITS.minVelocity) / (PROJECTILE_LIMITS.maxVelocity - PROJECTILE_LIMITS.minVelocity)) * 34;
  const vecEndX = originX + Math.cos(rad) * vectorLen;
  const vecEndY = originY - Math.sin(rad) * vectorLen;

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * xAxisMax);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yAxisMax);

  const formatTick = (val: number) =>
    Number.isInteger(val) ? val.toString() : val.toFixed(1);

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
          Auto-scaled · g = 9.81 m/s²
        </span>
      </div>

      {/* Simulation canvas (SVG) */}
      <div className="relative px-2 pt-2 sm:px-3 sm:pt-3">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`Projectile motion simulation with launch angle ${angleDeg} degrees, initial velocity ${velocity} metres per second, predicted range ${metrics.range.toFixed(2)} metres, and maximum height ${metrics.maxHeight.toFixed(2)} metres.`}
        >
          {/* Coordinate grid */}
          <g stroke="rgba(148, 163, 184, 0.13)" strokeWidth="1">
            {yTicks.map((tick) => {
              const y = toSvgY(tick);
              return (
                <line
                  key={`gy-${tick}`}
                  x1={MARGIN.left}
                  y1={y}
                  x2={SVG_WIDTH - MARGIN.right}
                  y2={y}
                />
              );
            })}
            {xTicks.map((tick) => {
              const x = toSvgX(tick);
              return (
                <line
                  key={`gx-${tick}`}
                  x1={x}
                  y1={MARGIN.top}
                  x2={x}
                  y2={originY}
                />
              );
            })}
          </g>

          {/* Axis ticks & labels */}
          <g
            fill="#94A3B8"
            fontSize="10"
            fontFamily="var(--font-mono)"
            className="tabular-nums"
          >
            {yTicks.map((tick) => (
              <text
                key={`ly-${tick}`}
                x={MARGIN.left - 8}
                y={toSvgY(tick) + 3.5}
                textAnchor="end"
              >
                {formatTick(tick)}
              </text>
            ))}
            {xTicks.map((tick) => (
              <text
                key={`lx-${tick}`}
                x={toSvgX(tick)}
                y={originY + 16}
                textAnchor="middle"
              >
                {formatTick(tick)}
              </text>
            ))}
            <text
              x={SVG_WIDTH - MARGIN.right}
              y={originY + 30}
              textAnchor="end"
              fill="#64748B"
              fontSize="10"
            >
              distance (m)
            </text>
            <text
              x={MARGIN.left}
              y={MARGIN.top - 11}
              textAnchor="start"
              fill="#64748B"
              fontSize="10"
            >
              height (m)
            </text>
          </g>

          {/* Ground baseline */}
          <line
            x1={MARGIN.left}
            y1={originY}
            x2={SVG_WIDTH - MARGIN.right}
            y2={originY}
            stroke="#475569"
            strokeWidth="1.75"
          />

          {/* Apex vertical indicator */}
          <line
            x1={apexSvgX}
            y1={apexSvgY}
            x2={apexSvgX}
            y2={originY}
            stroke="rgba(45, 212, 191, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle cx={apexSvgX} cy={apexSvgY} r="2.75" fill="#2DD4BF" />
          <text
            x={apexSvgX}
            y={Math.max(apexSvgY - 9, 14)}
            textAnchor="middle"
            fill="#5EEAD4"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            H {metrics.maxHeight.toFixed(1)} m
          </text>

          {/* Dotted predicted trajectory */}
          <path
            d={predictedPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="5 5"
            strokeOpacity="0.65"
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
            d={`M ${originX + arcRadius} ${originY} A ${arcRadius} ${arcRadius} 0 0 0 ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke="rgba(45, 212, 191, 0.75)"
            strokeWidth="1.5"
          />
          <text
            x={originX + Math.cos(rad / 2) * (arcRadius + 15)}
            y={originY - Math.sin(rad / 2) * (arcRadius + 11)}
            fill="#5EEAD4"
            fontSize="10"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
          >
            {angleDeg}°
          </text>

          {/* Launch velocity direction arrow (shown at origin when ready) */}
          {status === "ready" && (
            <g>
              <line
                x1={originX}
                y1={originY}
                x2={vecEndX}
                y2={vecEndY}
                stroke="#F97316"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.9"
              />
              <circle cx={vecEndX} cy={vecEndY} r="2.25" fill="#F97316" />
            </g>
          )}

          {/* Landing marker */}
          <circle
            cx={landingSvgX}
            cy={originY}
            r="3.5"
            fill="#0B1220"
            stroke="#38BDF8"
            strokeWidth="1.75"
          />

          {/* Origin marker */}
          <circle
            cx={originX}
            cy={originY}
            r="3.5"
            fill="#94A3B8"
            stroke="#0B1220"
            strokeWidth="1.5"
          />

          {/* Projectile */}
          <circle
            cx={projSvgX}
            cy={projSvgY}
            r="11"
            fill="#F97316"
            fillOpacity="0.22"
          />
          <circle
            cx={projSvgX}
            cy={projSvgY}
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
            {metrics.range.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-400">m</span>
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] font-medium text-slate-400">Max height</div>
          <div
            data-testid="metric-height"
            className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-white sm:text-base"
          >
            {metrics.maxHeight.toFixed(2)}{" "}
            <span className="text-xs font-normal text-slate-400">m</span>
          </div>
        </div>
        <div className="px-3 py-2.5 sm:px-4">
          <div className="text-[11px] font-medium text-slate-400">Flight time</div>
          <div
            data-testid="metric-time"
            className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-white sm:text-base"
          >
            {metrics.flightTime.toFixed(2)}{" "}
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
              min={PROJECTILE_LIMITS.minAngleDeg}
              max={PROJECTILE_LIMITS.maxAngleDeg}
              step={PROJECTILE_LIMITS.stepAngleDeg}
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
              min={PROJECTILE_LIMITS.minVelocity}
              max={PROJECTILE_LIMITS.maxVelocity}
              step={PROJECTILE_LIMITS.stepVelocity}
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

          <span className="font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-slate-400">
            t = {elapsedTime.toFixed(2)} s · y₀ = 0 m
          </span>
        </div>
      </div>
    </section>
  );
}
