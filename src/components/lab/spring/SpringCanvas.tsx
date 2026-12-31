"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  SPRING_BOUNDS,
  type SpringParameters,
  type SpringPredictions,
  type SpringState,
} from "@/lib/physics/spring";
import type { SpringDisplaySettings } from "@/lib/lab/spring-lab";
import { formatScientific } from "@/lib/lab/projectile-lab";
import {
  buildSpringPath,
  computeSpringLayout,
} from "@/lib/visualization/spring-geometry";

interface SpringCanvasProps {
  readonly parameters: SpringParameters;
  readonly predictions: SpringPredictions;
  readonly currentState: SpringState;
  readonly display: SpringDisplaySettings;
  readonly isFullscreen: boolean;
  readonly onDragDisplacement: (displacement: number) => void;
  readonly onReleaseFromDisplacement: (displacement: number) => void;
}

const REGIME_BADGE_COLOR: Record<SpringPredictions["regime"], string> = {
  undamped: "#60A5FA",
  underdamped: "#2DD4BF",
  critical: "#C4B5FD",
  overdamped: "#FB923C",
};

function renderHorizontalArrow(
  x1: number,
  y: number,
  dx: number,
  color: string,
  label: string,
  key: string,
  canvasWidth: number,
  labelAbove: boolean
) {
  if (Math.abs(dx) < 6) return null;
  const x2 = x1 + dx;
  const dir = dx >= 0 ? 1 : -1;
  const head = 7.5;
  const labelX = Math.min(canvasWidth - 16, Math.max(16, x2 + dir * 4));

  return (
    <g key={key}>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <polygon
        points={`${x2.toFixed(1)},${y.toFixed(1)} ${(x2 - dir * head).toFixed(1)},${(y - 4.2).toFixed(1)} ${(x2 - dir * head).toFixed(1)},${(y + 4.2).toFixed(1)}`}
        fill={color}
      />
      <text
        x={labelX}
        y={labelAbove ? y - 8 : y + 14}
        fill={color}
        fontSize="11"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        textAnchor={dir > 0 ? "start" : "end"}
      >
        {label}
      </text>
    </g>
  );
}

export function SpringCanvas({
  parameters,
  predictions,
  currentState,
  display,
  isFullscreen,
  onDragDisplacement,
  onReleaseFromDisplacement,
}: SpringCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ width: 760, height: 320 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    grabOffsetX: number;
    moved: boolean;
    lastX: number;
  }>({
    pointerId: null,
    startX: 0,
    grabOffsetX: 0,
    moved: false,
    lastX: parameters.initialDisplacement,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = (w: number, h: number) => {
      const nw = Math.max(260, Math.round(w));
      const nh = Math.max(220, Math.round(h));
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
    () => computeSpringLayout(size.width, size.height, predictions.displacementBound),
    [size.width, size.height, predictions.displacementBound]
  );

  const {
    wallX,
    wallTop,
    wallBottom,
    trackY,
    springY,
    damperY,
    blockWidth,
    blockHeight,
    equilibriumX,
    pixelsPerMetre,
    displacementDomain,
    coilCount,
  } = layout;

  const blockCenterX = equilibriumX + currentState.displacement * pixelsPerMetre;
  const blockLeftX = blockCenterX - blockWidth / 2;
  const blockTopY = trackY - blockHeight;
  const hasDamper = parameters.dampingCoefficient > 0;

  const springPath = useMemo(
    () => buildSpringPath(wallX, blockLeftX, springY, coilCount, layout.isMobile ? 10 : 12),
    [wallX, blockLeftX, springY, coilCount, layout.isMobile]
  );

  const clientToSvgX = useCallback(
    (clientX: number, clientY: number): number => {
      const svg = svgRef.current;
      if (!svg) return equilibriumX;
      const ctm = typeof svg.getScreenCTM === "function" ? svg.getScreenCTM() : null;
      if (ctm && typeof svg.createSVGPoint === "function") {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        return pt.matrixTransform(ctm.inverse()).x;
      }
      const rect = svg.getBoundingClientRect();
      return ((clientX - rect.left) / rect.width) * size.width;
    },
    [equilibriumX, size.width]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    const svgX = clientToSvgX(e.clientX, e.clientY);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      grabOffsetX: svgX - blockCenterX,
      moved: false,
      lastX: parameters.initialDisplacement,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    const dr = dragRef.current;
    if (dr.pointerId !== e.pointerId) return;
    if (!dr.moved && Math.abs(e.clientX - dr.startX) < 4) return;
    dr.moved = true;
    const svgX = clientToSvgX(e.clientX, e.clientY) - dr.grabOffsetX;
    const rawDisp = (svgX - equilibriumX) / pixelsPerMetre;
    const clamped = Number(
      Math.min(
        Math.max(rawDisp, Math.max(SPRING_BOUNDS.initialDisplacement.min, -displacementDomain)),
        Math.min(SPRING_BOUNDS.initialDisplacement.max, displacementDomain)
      ).toFixed(3)
    );
    dr.lastX = clamped;
    onDragDisplacement(clamped);
  };

  const finishDrag = useCallback(
    (e: React.PointerEvent<SVGGElement>, cancelled: boolean) => {
      const dr = dragRef.current;
      if (dr.pointerId !== e.pointerId) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      const moved = dr.moved;
      const disp = dr.lastX;
      dragRef.current.pointerId = null;
      dragRef.current.moved = false;
      setIsDragging(false);
      if (!cancelled && moved) {
        onReleaseFromDisplacement(disp);
      }
    },
    [onReleaseFromDisplacement]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dragRef.current.pointerId !== null) {
        dragRef.current.pointerId = null;
        dragRef.current.moved = false;
        setIsDragging(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Vector scales
  const maxForceRef = Math.max(1e-6, predictions.maxUndampedAcceleration * parameters.mass);
  const forceScale = (layout.isMobile ? 44 : 62) / maxForceRef;
  const velocityScale =
    predictions.maxUndampedSpeed > 1e-6
      ? (layout.isMobile ? 44 : 60) / predictions.maxUndampedSpeed
      : 0;

  const badgeColor = REGIME_BADGE_COLOR[predictions.regime];
  const anyVec =
    display.velocityVector ||
    display.springForceVector ||
    display.dampingForceVector ||
    display.netForceVector;

  // Damper cylinder geometry: keep rigid cylinder clear of the mass block even at max compression.
  const cylStart = wallX + 18;
  const minBlockLeftX = equilibriumX - displacementDomain * pixelsPerMetre - blockWidth / 2;
  const maxCylLen = Math.max(26, minBlockLeftX - cylStart - 12);
  const cylLen = Math.min(maxCylLen, Math.max(36, (equilibriumX - blockWidth / 2 - wallX) * 0.52));
  const rawPistonRatio = 0.5 + (blockCenterX - equilibriumX) / Math.max(80, displacementDomain * pixelsPerMetre * 2.2);
  const pistonX = Math.min(
    cylStart + cylLen - 6,
    Math.max(cylStart + 6, cylStart + cylLen * rawPistonRatio)
  );

  return (
    <div className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[#0B1220] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.5)]">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-4 py-2 text-[11px] font-[family-name:var(--font-mono)] text-slate-300">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-950"
            style={{ backgroundColor: badgeColor }}
          >
            {predictions.regimeLabel}
          </span>
          <span>
            ζ = {formatScientific(predictions.dampingRatio)} · c = {formatScientific(parameters.dampingCoefficient)} N·s/m
          </span>
        </div>
        <span className="text-slate-400">
          {predictions.isStationary
            ? "Stationary equilibrium (x₀ = 0, v₀ = 0)"
            : isDragging
            ? "Release to start from rest"
            : "Schematic scale · Drag the mass to stretch or compress"}
        </span>
      </div>

      {/* Main SVG Viewport */}
      <div
        ref={containerRef}
        style={{ background: "linear-gradient(180deg, #0B1220 0%, #0F1E36 100%)" }}
        className={`relative w-full overflow-hidden ${
          isFullscreen ? "h-[52vh] min-h-[300px]" : "h-[260px] sm:h-[305px] lg:h-[325px]"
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
          aria-label={`Horizontal spring-mass oscillator with mass ${parameters.mass} kg, stiffness ${parameters.springConstant} N/m, displacement ${formatScientific(currentState.displacement, 3)} m.`}
        >
          <defs>
            <pattern id="spring-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
            </pattern>
            <linearGradient id="spring-block-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width={size.width} height={size.height} fill="url(#spring-grid)" />

          {/* Fixed horizontal frictionless track */}
          <line
            x1={wallX}
            y1={trackY + 7}
            x2={size.width - 14}
            y2={trackY + 7}
            stroke="#475569"
            strokeWidth="3"
          />

          {/* Fixed left vertical support wall with hatching */}
          <line x1={wallX} y1={wallTop} x2={wallX} y2={wallBottom} stroke="#94A3B8" strokeWidth="4" />
          {Array.from({ length: 10 }, (_, i) => {
            const hy = wallTop + 8 + (i * (wallBottom - wallTop - 14)) / 9;
            return (
              <line
                key={i}
                x1={wallX}
                y1={hy}
                x2={wallX - 11}
                y2={hy + 9}
                stroke="#475569"
                strokeWidth="1.6"
              />
            );
          })}

          {/* Equilibrium reference line */}
          {display.equilibriumMarker && (
            <g>
              <line
                x1={equilibriumX}
                y1={wallTop + 14}
                x2={equilibriumX}
                y2={trackY + 34}
                stroke="rgba(45, 212, 191, 0.55)"
                strokeWidth="1.4"
                strokeDasharray="5 5"
              />
              <text
                x={equilibriumX}
                y={trackY + 52}
                fill="#5EEAD4"
                fontSize={layout.isMobile ? 10.5 : 11.5}
                fontFamily="var(--font-mono)"
                textAnchor="middle"
              >
                x = 0
              </text>
            </g>
          )}

          {/* Signed displacement measurement arrow (collision-free placement) */}
          {display.displacementAnnotation && Math.abs(currentState.displacement) > 1e-4 && (() => {
            const spanPx = Math.abs(blockCenterX - equilibriumX);
            const text = `${currentState.displacement >= 0 ? "+" : ""}${formatScientific(currentState.displacement, 2)} m`;
            if (spanPx >= 32) {
              return (
                <g>
                  <line
                    x1={equilibriumX}
                    y1={trackY + 26}
                    x2={blockCenterX}
                    y2={trackY + 26}
                    stroke="#FDE68A"
                    strokeWidth="2"
                  />
                  <text
                    x={(equilibriumX + blockCenterX) / 2}
                    y={trackY + 20}
                    fill="#FDE68A"
                    fontSize={layout.isMobile ? 10 : 11}
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                    textAnchor="middle"
                    className="tabular-nums"
                  >
                    {text}
                  </text>
                </g>
              );
            }
            // Small near-equilibrium displacement renders neatly at top-right to avoid colliding with x=0
            return (
              <text
                x={size.width - 14}
                y={22}
                fill="#FDE68A"
                fontSize={layout.isMobile ? 10.5 : 11.5}
                fontWeight="600"
                fontFamily="var(--font-mono)"
                textAnchor="end"
                className="tabular-nums"
              >
                x = {text}
              </text>
            );
          })()}

          {/* Procedural helical spring */}
          <path
            d={springPath}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Viscous damper connected in parallel when c > 0 */}
          {hasDamper && (
            <g opacity="0.95">
              {/* Wall rod */}
              <line x1={wallX} y1={damperY} x2={cylStart} y2={damperY} stroke={badgeColor} strokeWidth="2.2" />
              {/* Open cylinder */}
              <path
                d={`M ${cylStart + cylLen} ${damperY - 8} L ${cylStart} ${damperY - 8} L ${cylStart} ${damperY + 8} L ${cylStart + cylLen} ${damperY + 8}`}
                fill="rgba(15, 23, 42, 0.75)"
                stroke={badgeColor}
                strokeWidth="2"
              />
              {/* Piston head */}
              <line x1={pistonX} y1={damperY - 6} x2={pistonX} y2={damperY + 6} stroke="#F8FAFC" strokeWidth="3" />
              {/* Connecting rod to mass block */}
              <line x1={pistonX} y1={damperY} x2={blockLeftX} y2={damperY} stroke={badgeColor} strokeWidth="2.2" />
            </g>
          )}

          {/* Dynamic collision-free vector lanes stacked cleanly above the mass block */}
          {(() => {
            const lanes: { key: string; dx: number; color: string; label: string }[] = [];
            if (display.velocityVector && currentState.speed > 1e-3) {
              lanes.push({ key: "vec-v", dx: currentState.velocity * velocityScale, color: "#FBBF24", label: "v" });
            }
            if (display.springForceVector && Math.abs(currentState.springForce) > 1e-4) {
              lanes.push({ key: "vec-fs", dx: currentState.springForce * forceScale, color: "#38BDF8", label: "Fₛ" });
            }
            if (display.dampingForceVector && Math.abs(currentState.dampingForce) > 1e-4) {
              lanes.push({ key: "vec-fd", dx: currentState.dampingForce * forceScale, color: "#C084FC", label: "Fᵈ" });
            }
            if (display.netForceVector && Math.abs(currentState.netForce) > 1e-4) {
              lanes.push({ key: "vec-fnet", dx: currentState.netForce * forceScale, color: "#FB923C", label: "Fₙₑₜ" });
            }
            return lanes.map((lane, idx) =>
              renderHorizontalArrow(
                blockCenterX,
                blockTopY - 18 - idx * 21,
                lane.dx,
                lane.color,
                lane.label,
                lane.key,
                size.width,
                true
              )
            );
          })()}

          {/* Draggable mass block */}
          <g
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
            style={{ cursor: isDragging ? "grabbing" : "grab" }}
            role="slider"
            tabIndex={0}
            aria-label="Mass initial displacement"
            aria-valuemin={SPRING_BOUNDS.initialDisplacement.min}
            aria-valuemax={SPRING_BOUNDS.initialDisplacement.max}
            aria-valuenow={Number(parameters.initialDisplacement.toFixed(2))}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                onDragDisplacement(
                  Math.min(SPRING_BOUNDS.initialDisplacement.max, Number((parameters.initialDisplacement + 0.05).toFixed(2)))
                );
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                onDragDisplacement(
                  Math.max(SPRING_BOUNDS.initialDisplacement.min, Number((parameters.initialDisplacement - 0.05).toFixed(2)))
                );
              }
            }}
          >
            {/* Invisible generous touch hit area */}
            <rect
              x={blockLeftX - 10}
              y={blockTopY - 10}
              width={blockWidth + 20}
              height={blockHeight + 22}
              fill="transparent"
            />
            <rect
              x={blockLeftX}
              y={blockTopY}
              width={blockWidth}
              height={blockHeight}
              rx={10}
              fill="url(#spring-block-grad)"
              stroke={isDragging ? "#FDE68A" : "#93C5FD"}
              strokeWidth={isDragging ? 2.8 : 1.75}
            />
            {/* Highlight strip */}
            <rect
              x={blockLeftX + 6}
              y={blockTopY + 5}
              width={blockWidth - 12}
              height={5}
              rx={2.5}
              fill="rgba(255,255,255,0.22)"
            />
            <text
              x={blockCenterX}
              y={blockTopY + blockHeight / 2 + 5}
              fill="#FFFFFF"
              fontSize={layout.isMobile ? 11.5 : 13}
              fontWeight="600"
              fontFamily="var(--font-mono)"
              textAnchor="middle"
              className="tabular-nums"
            >
              {formatScientific(parameters.mass, parameters.mass < 1 ? 2 : 1)} kg
            </text>
            {/* Schematic frictionless track rollers */}
            <circle cx={blockLeftX + 14} cy={trackY + 3} r={4} fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
            <circle cx={blockLeftX + blockWidth - 14} cy={trackY + 3} r={4} fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
          </g>
        </svg>

        {/* Vector legend */}
        {anyVec && (
          <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/15 bg-[#0B1220]/85 px-3 py-1 text-[10px] text-slate-200 backdrop-blur-xs">
            {display.velocityVector && <span className="text-[#FDE68A]">v = velocity</span>}
            {display.springForceVector && <span className="text-[#7DD3FC]">Fₛ = −kx</span>}
            {display.dampingForceVector && <span className="text-[#D8B4FE]">F<sub>d</sub> = −cv</span>}
            {display.netForceVector && <span className="text-[#FDBA74]">F<sub>net</sub> = F<sub>s</sub> + F<sub>d</sub></span>}
          </div>
        )}
      </div>
    </div>
  );
}
