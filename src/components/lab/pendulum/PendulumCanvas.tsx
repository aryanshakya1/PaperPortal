"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { degreesToRadians, radiansToDegrees } from "@/lib/physics";
import {
  PENDULUM_BOUNDS,
  type PendulumParameters,
  type PendulumPredictions,
  type PendulumState,
} from "@/lib/physics/pendulum";
import type { PendulumDisplaySettings } from "@/lib/lab/pendulum-lab";
import { formatScientific, type EnvironmentId } from "@/lib/lab/projectile-lab";
import {
  computePendulumLayout,
  placePendulumAnnotations,
} from "@/lib/visualization/pendulum-geometry";

interface PendulumCanvasProps {
  readonly parameters: PendulumParameters;
  readonly predictions: PendulumPredictions;
  readonly currentState: PendulumState;
  readonly environment: EnvironmentId;
  readonly display: PendulumDisplaySettings;
  readonly isFullscreen: boolean;
  readonly onDragAngle: (angleDeg: number) => void;
  readonly onReleaseFromAngle: (angleDeg: number) => void;
}

const ENV_TINT: Record<EnvironmentId, { bgTop: string; bgBottom: string; badge: string }> = {
  earth: { bgTop: "#0B1220", bgBottom: "#0F1E36", badge: "EARTH" },
  moon: { bgTop: "#0E101A", bgBottom: "#1B1E2E", badge: "MOON" },
  mars: { bgTop: "#140E12", bgBottom: "#2A1717", badge: "MARS" },
  jupiter: { bgTop: "#131018", bgBottom: "#241D1B", badge: "JUPITER" },
  custom: { bgTop: "#0B1220", bgBottom: "#112233", badge: "CUSTOM" },
};

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngleRad: number,
  endAngleRad: number
): string {
  const x1 = cx + radius * Math.sin(startAngleRad);
  const y1 = cy + radius * Math.cos(startAngleRad);
  const x2 = cx + radius * Math.sin(endAngleRad);
  const y2 = cy + radius * Math.cos(endAngleRad);
  const sweep = endAngleRad >= startAngleRad ? 0 : 1;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 ${sweep} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function renderArrow(
  x1: number,
  y1: number,
  dx: number,
  dy: number,
  color: string,
  label: string,
  key: string,
  canvasWidth: number,
  canvasHeight: number
) {
  const len = Math.hypot(dx, dy);
  if (len < 6) return null;
  const x2 = x1 + dx;
  const y2 = y1 + dy;
  const ux = dx / len;
  const uy = dy / len;
  const head = 8;
  const px = -uy;
  const py = ux;
  const tipLeftX = x2 - ux * head + px * 4.5;
  const tipLeftY = y2 - uy * head + py * 4.5;
  const tipRightX = x2 - ux * head - px * 4.5;
  const tipRightY = y2 - uy * head - py * 4.5;

  // Keep vector label inside visible canvas bounds
  const labelX = Math.min(canvasWidth - 14, Math.max(14, x2 + ux * 12));
  const labelY = Math.min(canvasHeight - 10, Math.max(18, y2 + uy * 12 + 4));

  return (
    <g key={key}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <polygon
        points={`${x2.toFixed(1)},${y2.toFixed(1)} ${tipLeftX.toFixed(1)},${tipLeftY.toFixed(1)} ${tipRightX.toFixed(1)},${tipRightY.toFixed(1)}`}
        fill={color}
      />
      <text
        x={labelX}
        y={labelY}
        fill={color}
        fontSize="11.5"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        textAnchor={ux >= -0.2 ? "start" : "end"}
      >
        {label}
      </text>
    </g>
  );
}

export function PendulumCanvas({
  parameters,
  predictions,
  currentState,
  environment,
  display,
  isFullscreen,
  onDragAngle,
  onReleaseFromAngle,
}: PendulumCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ width: 760, height: 390 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    moved: boolean;
    lastAngleDeg: number;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    moved: false,
    lastAngleDeg: parameters.releaseAngle,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = (w: number, h: number) => {
      const nw = Math.max(280, Math.round(w));
      const nh = Math.max(260, Math.round(h));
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

  const layout = useMemo(
    () => computePendulumLayout(size.width, size.height, parameters.length),
    [size.width, size.height, parameters.length]
  );

  const {
    pivotX,
    pivotY,
    stringPx,
    bobRadius,
    hitRadius,
    angleArcRadius,
    beamHalfWidth,
    labelFontSize,
  } = layout;

  const theta = currentState.angleRad;
  const theta0 = degreesToRadians(parameters.releaseAngle);
  const bobX = pivotX + stringPx * Math.sin(theta);
  const bobY = pivotY + stringPx * Math.cos(theta);

  // Small-angle ghost position
  const ghostX = pivotX + stringPx * Math.sin(currentState.smallAngleRad);
  const ghostY = pivotY + stringPx * Math.cos(currentState.smallAngleRad);

  const angleText = `${formatScientific(currentState.angleDeg, 1)}°`;
  const lengthText = `L = ${formatScientific(parameters.length)} m`;
  const annotations = useMemo(
    () =>
      placePendulumAnnotations(
        layout,
        theta,
        angleText,
        lengthText,
        display.angleAnnotation,
        display.lengthAnnotation
      ),
    [layout, theta, angleText, lengthText, display.angleAnnotation, display.lengthAnnotation]
  );

  const clientToAngleDeg = useCallback(
    (clientX: number, clientY: number): number => {
      const svg = svgRef.current;
      if (!svg) return parameters.releaseAngle;
      let x = 0;
      let y = 0;
      const ctm = typeof svg.getScreenCTM === "function" ? svg.getScreenCTM() : null;
      if (ctm && typeof svg.createSVGPoint === "function") {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const svgPt = pt.matrixTransform(ctm.inverse());
        x = svgPt.x;
        y = svgPt.y;
      } else {
        const rect = svg.getBoundingClientRect();
        x = ((clientX - rect.left) / rect.width) * size.width;
        y = ((clientY - rect.top) / rect.height) * size.height;
      }
      const dx = x - pivotX;
      const dy = Math.max(10, y - pivotY);
      const rawDeg = radiansToDegrees(Math.atan2(dx, dy));
      return Number(
        Math.min(
          Math.max(rawDeg, PENDULUM_BOUNDS.releaseAngle.min),
          PENDULUM_BOUNDS.releaseAngle.max
        ).toFixed(1)
      );
    },
    [parameters.releaseAngle, pivotX, pivotY, size.height, size.width]
  );

  const handleBobPointerDown = (event: React.PointerEvent<SVGGElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget;
    if (typeof target.setPointerCapture === "function") {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Safe fallback if browser declines capture
      }
    }
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      lastAngleDeg: parameters.releaseAngle,
    };
    setIsDragging(true);
  };

  const handleBobPointerMove = (event: React.PointerEvent<SVGGElement>) => {
    const ds = dragStateRef.current;
    if (ds.pointerId !== event.pointerId) return;
    const dist = Math.hypot(event.clientX - ds.startX, event.clientY - ds.startY);
    if (!ds.moved && dist < 4) return;
    ds.moved = true;
    const nextAngle = clientToAngleDeg(event.clientX, event.clientY);
    ds.lastAngleDeg = nextAngle;
    onDragAngle(nextAngle);
  };

  const finishDrag = useCallback(
    (event: React.PointerEvent<SVGGElement>, cancelled: boolean) => {
      const ds = dragStateRef.current;
      if (ds.pointerId !== event.pointerId) return;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
      const didMove = ds.moved;
      const angle = ds.lastAngleDeg;
      dragStateRef.current.pointerId = null;
      dragStateRef.current.moved = false;
      setIsDragging(false);

      if (!cancelled && didMove) {
        onReleaseFromAngle(angle);
      }
    },
    [onReleaseFromAngle]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dragStateRef.current.pointerId !== null) {
        dragStateRef.current.pointerId = null;
        dragStateRef.current.moved = false;
        setIsDragging(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Vector computations (scaled cleanly for visual clarity)
  const weightMag = parameters.mass * parameters.gravity;
  const maxForceRef = Math.max(1e-6, predictions.maxTension, weightMag);
  const forceScale = 58 / maxForceRef;

  const velocityScale =
    predictions.maxSpeed > 1e-6 ? 56 / predictions.maxSpeed : 0;
  const tangentX = Math.cos(theta);
  const tangentY = -Math.sin(theta);

  const env = ENV_TINT[environment];
  const sweepMax = Math.max(Math.abs(theta0), Math.PI / 6);
  const arcPath = useMemo(
    () => describeArc(pivotX, pivotY, stringPx, -sweepMax, sweepMax),
    [pivotX, pivotY, stringPx, sweepMax]
  );

  const angleArcPath =
    Math.abs(theta) > 0.03
      ? describeArc(pivotX, pivotY, angleArcRadius, Math.min(0, theta), Math.max(0, theta))
      : "";

  const leftTurnX = pivotX - stringPx * Math.sin(Math.abs(theta0));
  const leftTurnY = pivotY + stringPx * Math.cos(Math.abs(theta0));
  const rightTurnX = pivotX + stringPx * Math.sin(Math.abs(theta0));
  const rightTurnY = pivotY + stringPx * Math.cos(Math.abs(theta0));

  const anyForceVector =
    display.weightVector || display.tensionVector || display.restoringForceVector;

  return (
    <div className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[#0B1220] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.5)]">
      {/* Canvas Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-2 text-[11px] font-[family-name:var(--font-mono)] text-slate-300">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-sky-300">
            {env.badge}
          </span>
          <span>
            g = {formatScientific(parameters.gravity)} m/s² · L = {formatScientific(parameters.length)} m · θ₀ = {formatScientific(parameters.releaseAngle, 1)}°
          </span>
        </div>
        <span className="text-slate-400">
          {predictions.isStationary
            ? "Stationary equilibrium (θ₀ = 0°)"
            : isDragging
            ? "Release to swing from rest"
            : "Schematic scale · Drag bob to release"}
        </span>
      </div>

      {/* Main SVG Viewport */}
      <div
        ref={containerRef}
        style={{ background: `linear-gradient(180deg, ${env.bgTop} 0%, ${env.bgBottom} 100%)` }}
        className={`relative w-full overflow-hidden ${
          isFullscreen ? "h-[60vh] min-h-[380px]" : "h-[300px] sm:h-[365px] lg:h-[395px]"
        }`}
      >
        <svg
          ref={svgRef}
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="block h-full w-full select-none touch-none"
          role="img"
          aria-label={`Simple pendulum with length ${parameters.length} metres, currently at ${angleText}.`}
        >
          <defs>
            <linearGradient id="pend-bg-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={env.bgTop} />
              <stop offset="100%" stopColor={env.bgBottom} />
            </linearGradient>
            <radialGradient id="pend-bob-grad" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="40%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#9A3412" />
            </radialGradient>
            <pattern id="pend-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={size.width} height={size.height} fill="url(#pend-bg-grad)" />
          <rect x="0" y="0" width={size.width} height={size.height} fill="url(#pend-grid)" />

          {/* Fixed horizontal support beam */}
          <line
            x1={pivotX - beamHalfWidth}
            y1={pivotY}
            x2={pivotX + beamHalfWidth}
            y2={pivotY}
            stroke="#64748B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[-0.82, -0.58, -0.34, -0.1, 0.14, 0.38, 0.62].map((frac) => {
            const hx = pivotX + beamHalfWidth * frac;
            return (
              <line
                key={frac}
                x1={hx}
                y1={pivotY}
                x2={hx + 10}
                y2={pivotY - 11}
                stroke="#475569"
                strokeWidth="1.6"
              />
            );
          })}

          {/* Downward vertical equilibrium reference line */}
          <line
            x1={pivotX}
            y1={pivotY}
            x2={pivotX}
            y2={pivotY + stringPx + 22}
            stroke="rgba(148, 163, 184, 0.35)"
            strokeWidth="1.25"
            strokeDasharray="5 5"
          />

          {/* Lowest-point equilibrium marker */}
          <circle
            cx={pivotX}
            cy={pivotY + stringPx}
            r="3.5"
            fill="#0B1220"
            stroke="#2DD4BF"
            strokeWidth="1.6"
          />

          {/* Circular motion arc */}
          {display.motionPath && (
            <path
              d={arcPath}
              fill="none"
              stroke="rgba(56, 189, 248, 0.35)"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
          )}

          {/* Turning point markers */}
          {!predictions.isStationary && (
            <g opacity="0.65">
              <circle cx={leftTurnX} cy={leftTurnY} r="3" fill="#38BDF8" />
              <circle cx={rightTurnX} cy={rightTurnY} r="3" fill="#38BDF8" />
            </g>
          )}

          {/* Angle displacement arc & collision-aware label */}
          {display.angleAnnotation && angleArcPath && (
            <g>
              <path d={angleArcPath} fill="none" stroke="#FBBF24" strokeWidth="1.75" />
              {annotations.angleLabel.visible && (
                <text
                  x={annotations.angleLabel.x}
                  y={annotations.angleLabel.y}
                  fill="#FDE68A"
                  fontSize={labelFontSize}
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                  textAnchor={annotations.angleLabel.anchor}
                  className="tabular-nums"
                >
                  {angleText}
                </text>
              )}
            </g>
          )}

          {/* Optional small-angle approximation ghost pendulum */}
          {display.smallAngleOverlay && !predictions.isStationary && (
            <g opacity="0.65">
              <line
                x1={pivotX}
                y1={pivotY}
                x2={ghostX}
                y2={ghostY}
                stroke="#2DD4BF"
                strokeWidth="1.75"
                strokeDasharray="5 4"
              />
              <circle
                cx={ghostX}
                cy={ghostY}
                r={bobRadius - 2}
                fill="rgba(45, 212, 191, 0.16)"
                stroke="#2DD4BF"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </g>
          )}

          {/* Main nonlinear pendulum string */}
          <line
            x1={pivotX}
            y1={pivotY}
            x2={bobX}
            y2={bobY}
            stroke="#E2E8F0"
            strokeWidth="2.4"
          />

          {/* Collision-aware length annotation */}
          {annotations.lengthLabel.visible && (
            <text
              x={annotations.lengthLabel.x}
              y={annotations.lengthLabel.y}
              fill="#CBD5E1"
              fontSize={labelFontSize}
              fontFamily="var(--font-mono)"
              textAnchor={annotations.lengthLabel.anchor}
              className="tabular-nums"
            >
              {lengthText}
            </text>
          )}

          {/* Pivot pin */}
          <circle cx={pivotX} cy={pivotY} r="5.5" fill="#F8FAFC" stroke="#2563EB" strokeWidth="2.2" />

          {/* Force & velocity vectors (scientifically exact labels & zero-magnitude guards) */}
          {display.weightVector &&
            renderArrow(
              bobX,
              bobY,
              0,
              weightMag * forceScale,
              "#F87171",
              "W",
              "vec-weight",
              size.width,
              size.height
            )}
          {display.tensionVector &&
            Math.abs(currentState.tension) > 1e-4 &&
            renderArrow(
              bobX,
              bobY,
              -Math.sin(theta) * currentState.tension * forceScale,
              -Math.cos(theta) * currentState.tension * forceScale,
              "#38BDF8",
              "T",
              "vec-tension",
              size.width,
              size.height
            )}
          {display.restoringForceVector &&
            Math.abs(currentState.restoringForce) > 1e-4 &&
            renderArrow(
              bobX,
              bobY,
              tangentX * currentState.restoringForce * forceScale,
              tangentY * currentState.restoringForce * forceScale,
              "#C084FC",
              "Fₜ",
              "vec-restoring",
              size.width,
              size.height
            )}
          {display.velocityVector &&
            currentState.speed > 1e-3 &&
            renderArrow(
              bobX,
              bobY,
              tangentX * currentState.tangentialVelocity * velocityScale,
              tangentY * currentState.tangentialVelocity * velocityScale,
              "#FBBF24",
              "v",
              "vec-velocity",
              size.width,
              size.height
            )}

          {/* Interactive draggable pendulum bob */}
          <g
            onPointerDown={handleBobPointerDown}
            onPointerMove={handleBobPointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
            style={{ cursor: isDragging ? "grabbing" : "grab" }}
            role="slider"
            tabIndex={0}
            aria-label="Pendulum bob release angle"
            aria-valuemin={PENDULUM_BOUNDS.releaseAngle.min}
            aria-valuemax={PENDULUM_BOUNDS.releaseAngle.max}
            aria-valuenow={Math.round(parameters.releaseAngle)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                onDragAngle(Math.min(90, parameters.releaseAngle + 5));
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                onDragAngle(Math.max(-90, parameters.releaseAngle - 5));
              }
            }}
          >
            {/* Larger invisible hit target (>= 48×48 CSS px) for easy touch dragging */}
            <circle cx={bobX} cy={bobY} r={hitRadius} fill="transparent" />
            <circle
              cx={bobX}
              cy={bobY}
              r={bobRadius}
              fill="url(#pend-bob-grad)"
              stroke={isDragging ? "#FDE68A" : "#FFF7ED"}
              strokeWidth={isDragging ? 3 : 1.75}
            />
            <circle
              cx={bobX - bobRadius * 0.28}
              cy={bobY - bobRadius * 0.3}
              r={bobRadius * 0.22}
              fill="rgba(255,255,255,0.45)"
            />
          </g>
        </svg>

        {/* Legend for small-angle overlay & active force vectors */}
        {((display.smallAngleOverlay && !predictions.isStationary) || anyForceVector) && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/15 bg-[#0B1220]/85 px-3 py-1.5 text-[10.5px] text-slate-200 backdrop-blur-xs">
            {display.smallAngleOverlay && !predictions.isStationary && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" aria-hidden="true" />
                  Nonlinear (RK4)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[#2DD4BF] bg-[#2DD4BF]/25" aria-hidden="true" />
                  Small-angle · Period error {formatScientific(predictions.approximationErrorPercent)}%
                </span>
              </>
            )}
            {display.weightVector && (
              <span className="text-[#FCA5A5]">W = mg</span>
            )}
            {display.tensionVector && (
              <span className="text-[#7DD3FC]">T = tension</span>
            )}
            {display.restoringForceVector && (
              <span className="text-[#D8B4FE]">Fₜ = −mg sin θ (weight component)</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
