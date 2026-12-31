"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Lock, Maximize, Unlock } from "lucide-react";
import {
  degreesToRadians,
  sampleProjectileTrajectory,
  type ProjectileParameters,
  type ProjectileState,
  type ProjectileSummary,
} from "@/lib/physics";
import {
  calculateProjectileViewport,
  computeNiceTicks,
  formatTickValue,
  worldToScreen,
  type ProjectileViewport,
} from "@/lib/visualization/coordinates";
import {
  doesTrajectoryExceedViewport,
  formatScientific,
  vectorHandleToParams,
  velocityToVectorLength,
  type DisplaySettings,
  type EnvironmentId,
  type PlaybackStatus,
  type ViewportMode,
} from "@/lib/lab/projectile-lab";
import { PlanetaryBackground } from "@/components/lab/environments/PlanetaryBackground";

interface ProjectileCanvasProps {
  readonly parameters: ProjectileParameters;
  readonly summary: ProjectileSummary;
  readonly currentState: ProjectileState;
  readonly environment: EnvironmentId;
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly display: DisplaySettings;
  readonly viewportMode: ViewportMode;
  readonly onViewportModeChange: (mode: ViewportMode) => void;
  readonly onLaunchVectorChange: (initialVelocity: number, launchAngle: number) => void;
  readonly isFullscreen?: boolean;
}

interface CanvasSize {
  readonly width: number;
  readonly height: number;
}

interface LockedWorldBounds {
  readonly worldMaxX: number;
  readonly worldMaxY: number;
  readonly isVerticalOnly: boolean;
}

const DEFAULT_SIZE: CanvasSize = { width: 760, height: 370 };

export function ProjectileCanvas({
  parameters,
  summary,
  currentState,
  environment,
  status,
  elapsedTime,
  display,
  viewportMode,
  onViewportModeChange,
  onLaunchVectorChange,
  isFullscreen = false,
}: ProjectileCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState<CanvasSize>(DEFAULT_SIZE);
  const [lockedBounds, setLockedBounds] = useState<LockedWorldBounds | null>(null);
  const [dragFrozenBounds, setDragFrozenBounds] = useState<LockedWorldBounds | null>(null);
  const dragOriginPointerRef = useRef<{ x: number; y: number; maxVelocity: number; moved: boolean } | null>(null);
  const isDraggingVector = dragFrozenBounds !== null;

  // Measure actual CSS pixel dimensions so SVG text renders crisply at true pixel size.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = (width: number, height: number) => {
      const nextW = Math.max(280, Math.round(width));
      const nextH = Math.max(240, Math.round(height));
      setSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      updateSize(rect.width, rect.height);
    }

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isMobile = size.width < 520;
  const padding = useMemo(
    () => ({
      top: 34,
      right: isMobile ? 22 : 30,
      bottom: isMobile ? 40 : 44,
      left: isMobile ? 44 : 54,
    }),
    [isMobile]
  );

  // Compute live auto-fit true-scale viewport.
  const autoViewport = useMemo(
    () =>
      calculateProjectileViewport(parameters, summary, {
        width: size.width,
        height: size.height,
        padding,
        headroomRatio: 0.14,
      }),
    [parameters, summary, size.width, size.height, padding]
  );

  // Build fixed viewport from locked world bounds when Fixed mode or active vector drag is engaged.
  const activeBounds: LockedWorldBounds | null =
    dragFrozenBounds ?? (viewportMode === "fixed" ? lockedBounds : null);

  const viewport = useMemo<ProjectileViewport>(() => {
    if (!activeBounds) return autoViewport;

    const plotWidth = size.width - padding.left - padding.right;
    const plotHeight = size.height - padding.top - padding.bottom;
    const scaleX = plotWidth / Math.max(activeBounds.worldMaxX, 0.5);
    const scaleY = plotHeight / Math.max(activeBounds.worldMaxY, 0.5);
    const pixelsPerMetre = Math.min(scaleX, scaleY);
    const worldMaxX = plotWidth / pixelsPerMetre;
    const worldMaxY = plotHeight / pixelsPerMetre;
    const originScreenX = activeBounds.isVerticalOnly
      ? padding.left + plotWidth / 2
      : padding.left;
    const originScreenY = size.height - padding.bottom;

    return {
      width: size.width,
      height: size.height,
      padding,
      plotWidth,
      plotHeight,
      worldMinX: activeBounds.isVerticalOnly ? -worldMaxX / 2 : 0,
      worldMaxX: activeBounds.isVerticalOnly ? worldMaxX / 2 : worldMaxX,
      worldMinY: 0,
      worldMaxY,
      pixelsPerMetre,
      originScreenX,
      originScreenY,
    };
  }, [activeBounds, autoViewport, size.width, size.height, padding]);

  const exceedsViewport =
    viewportMode === "fixed" &&
    !isDraggingVector &&
    doesTrajectoryExceedViewport(parameters, summary, viewport);

  const handleToggleViewportMode = () => {
    if (viewportMode === "auto") {
      setLockedBounds({
        worldMaxX: viewport.worldMaxX - viewport.worldMinX,
        worldMaxY: viewport.worldMaxY,
        isVerticalOnly: summary.horizontalRange === 0,
      });
      onViewportModeChange("fixed");
    } else {
      setLockedBounds(null);
      onViewportModeChange("auto");
    }
  };

  const handleFitTrajectory = () => {
    setLockedBounds(null);
    onViewportModeChange("auto");
  };

  // Precompute ticks at adaptive density for mobile vs desktop.
  const xTickData = useMemo(
    () => computeNiceTicks(viewport.worldMaxX, isMobile ? 4 : 6),
    [viewport.worldMaxX, isMobile]
  );
  const yTickData = useMemo(
    () => computeNiceTicks(viewport.worldMaxY, isMobile ? 4 : 5),
    [viewport.worldMaxY, isMobile]
  );

  // Predicted path (memoized strictly on physical parameters + viewport, never per frame).
  const predictedPath = useMemo(() => {
    if (!display.predictedTrajectory) return "";
    const samples = sampleProjectileTrajectory(parameters, 120);
    return samples
      .map((s, idx) => {
        const pt = worldToScreen(s.position, viewport);
        return `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      })
      .join(" ");
  }, [parameters, viewport, display.predictedTrajectory]);

  const trailPath = useMemo(() => {
    if (!display.motionTrail || elapsedTime <= 0.001) return "";
    const samples = sampleProjectileTrajectory(parameters, 72, { maxTime: elapsedTime });
    return samples
      .map((s, idx) => {
        const pt = worldToScreen(s.position, viewport);
        return `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      })
      .join(" ");
  }, [parameters, elapsedTime, viewport, display.motionTrail]);

  const launchPt = worldToScreen({ x: 0, y: parameters.initialHeight }, viewport);
  const groundOriginPt = worldToScreen({ x: 0, y: 0 }, viewport);
  const landingPt = worldToScreen({ x: summary.horizontalRange, y: 0 }, viewport);
  const apexPt = worldToScreen(summary.apex, viewport);
  const projPt = worldToScreen(currentState.position, viewport);

  const groundY = groundOriginPt.y;
  const plotLeft = padding.left;
  const plotRight = size.width - padding.right;
  const plotTop = padding.top;

  // Draggable launch vector handle geometry (shown during ready state).
  const launchRad = degreesToRadians(parameters.launchAngle);
  const launchHandleLen = velocityToVectorLength(parameters.initialVelocity);
  const launchHandleEndX = launchPt.x + Math.cos(launchRad) * launchHandleLen;
  const launchHandleEndY = launchPt.y - Math.sin(launchRad) * launchHandleLen;

  const angleArcRadius = 30;
  const angleArcEndX = launchPt.x + Math.cos(launchRad) * angleArcRadius;
  const angleArcEndY = launchPt.y - Math.sin(launchRad) * angleArcRadius;

  // Instantaneous velocity vector scale (distinct from world metres).
  const velScale = useMemo(() => {
    const refSpeed = Math.max(summary.impactSpeed, parameters.initialVelocity, 10);
    return Math.min(72 / refSpeed, 3.2);
  }, [summary.impactSpeed, parameters.initialVelocity]);

  const vxLen = currentState.velocity.x * velScale;
  const vyLen = -currentState.velocity.y * velScale; // screen +y is down
  const vEndX = projPt.x + vxLen;
  const vEndY = projPt.y + vyLen;
  const gravityLen = 34;

  // Pointer drag handlers for launch vector aiming
  const handleVectorPointerDown = (e: ReactPointerEvent<SVGGElement>) => {
    if (status !== "ready") return;
    e.preventDefault();
    e.stopPropagation();

    dragOriginPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      maxVelocity: Math.max(80, parameters.initialVelocity),
      moved: false,
    };

    setDragFrozenBounds({
      worldMaxX: viewport.worldMaxX - viewport.worldMinX,
      worldMaxY: viewport.worldMaxY,
      isVerticalOnly: summary.horizontalRange === 0,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleVectorPointerMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!isDraggingVector || !svgRef.current || !dragOriginPointerRef.current) return;
    const dragInfo = dragOriginPointerRef.current;

    if (!dragInfo.moved) {
      const dist = Math.hypot(e.clientX - dragInfo.x, e.clientY - dragInfo.y);
      if (dist < 3) return;
      dragInfo.moved = true;
    }

    const rect = svgRef.current.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;
    const { initialVelocity, launchAngle } = vectorHandleToParams(
      pointerX - launchPt.x,
      pointerY - launchPt.y,
      dragInfo.maxVelocity
    );
    onLaunchVectorChange(initialVelocity, launchAngle);
  };

  const finishVectorDrag = (e: ReactPointerEvent<SVGGElement>) => {
    if (!isDraggingVector) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Capture may already have been released on cancel.
    }
    dragOriginPointerRef.current = null;
    setDragFrozenBounds(null);
  };

  const axisFontSize = isMobile ? 11 : 12;
  const annotationFontSize = isMobile ? 11 : 12;

  const apexLabelX = Math.max(plotLeft + 44, Math.min(plotRight - 44, apexPt.x));
  const apexLabelY = Math.min(groundY - 26, Math.max(plotTop - 10, apexPt.y - 12));

  const showMultipleVectors =
    display.velocityVector && (display.gravityVector || display.velocityComponents);

  return (
    <div className="overflow-hidden rounded-[16px] border border-[#1E2D45] bg-[#0B1220] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.5)]">
      {/* Compact viewport status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2D45] bg-[#0F1A2E] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "running"
                ? "bg-[#F97316]"
                : status === "completed"
                ? "bg-[#059669]"
                : status === "paused"
                ? "bg-[#FBBF24]"
                : "bg-[#38BDF8]"
            }`}
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-wider text-slate-200">
            {status}
          </span>
          <span className="hidden font-[family-name:var(--font-mono)] text-[11px] text-slate-400 sm:inline">
            · True scale 1:1
          </span>
          {status === "ready" && parameters.initialVelocity > 0 && (
            <span className="hidden rounded bg-[#17253F] px-2 py-0.5 text-[11px] text-sky-300 md:inline">
              Drag the arrow to aim
            </span>
          )}
          {status === "ready" && parameters.initialVelocity === 0 && (
            <span className="hidden rounded bg-[#17253F] px-2 py-0.5 text-[11px] text-slate-300 md:inline">
              Stationary release (v₀ = 0 m/s)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {exceedsViewport && (
            <button
              type="button"
              onClick={handleFitTrajectory}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Maximize className="h-3 w-3" aria-hidden="true" />
              Fit trajectory
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleViewportMode}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A3B57] bg-[#132038] px-2.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-[#1A2B4A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-pressed={viewportMode === "fixed"}
            title={
              viewportMode === "fixed"
                ? "Switch to auto-fit viewport"
                : "Lock current world scale to compare parameter changes"
            }
          >
            {viewportMode === "fixed" ? (
              <Lock className="h-3 w-3 text-sky-300" aria-hidden="true" />
            ) : (
              <Unlock className="h-3 w-3 text-slate-400" aria-hidden="true" />
            )}
            <span>{viewportMode === "fixed" ? "Fixed scale" : "Auto-fit"}</span>
          </button>
        </div>
      </div>

      {/* Responsive SVG plot surface */}
      <div
        ref={containerRef}
        className={`relative w-full ${
          isFullscreen
            ? "h-[52vh] min-h-[300px] sm:h-[58vh]"
            : "h-[280px] sm:h-[340px] lg:h-[370px] xl:h-[395px]"
        }`}
      >
        <svg
          ref={svgRef}
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="block h-full w-full select-none"
          role="img"
          aria-label={`Projectile motion simulation in ${environment} environment at true scale. Range ${formatScientific(summary.horizontalRange)} metres, maximum height ${formatScientific(summary.maximumHeight)} metres, flight time ${formatScientific(summary.timeOfFlight)} seconds.`}
        >
          <defs>
            <clipPath id="pp-lab-plot-clip">
              <rect
                x={plotLeft}
                y={plotTop - 16}
                width={Math.max(1, viewport.plotWidth)}
                height={Math.max(1, viewport.plotHeight + 24)}
              />
            </clipPath>
            <marker
              id="pp-arrow-velocity"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="#FBBF24" />
            </marker>
            <marker
              id="pp-arrow-gravity"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="#F87171" />
            </marker>
          </defs>

          {/* Decorative planetary background */}
          <PlanetaryBackground
            environment={environment}
            width={size.width}
            height={size.height}
            groundY={groundY}
            visible={display.environmentArtwork}
          />

          {/* Coordinate grid */}
          {display.coordinateGrid && (
            <g stroke="rgba(148, 163, 184, 0.16)" strokeWidth="1">
              {yTickData.ticks.map((tick) => {
                const y = worldToScreen({ x: 0, y: tick }, viewport).y;
                if (y < plotTop - 2 || y > groundY + 1) return null;
                return (
                  <line key={`gy-${tick}`} x1={plotLeft} y1={y} x2={plotRight} y2={y} />
                );
              })}
              {xTickData.ticks.map((tick) => {
                const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
                if (x < plotLeft - 1 || x > plotRight + 2) return null;
                return (
                  <line key={`gx-${tick}`} x1={x} y1={plotTop} x2={x} y2={groundY} />
                );
              })}
            </g>
          )}

          {/* Ground / reference plane line */}
          <line
            x1={plotLeft}
            y1={groundY}
            x2={plotRight}
            y2={groundY}
            stroke={environment === "jupiter" ? "#D97706" : "#64748B"}
            strokeWidth="1.75"
            strokeDasharray={environment === "jupiter" ? "6 4" : undefined}
          />

          {/* Axis ticks & crisp CSS-pixel labels */}
          <g
            fill="#CBD5E1"
            fontSize={axisFontSize}
            fontFamily="var(--font-mono)"
            className="tabular-nums"
          >
            {yTickData.ticks.map((tick) => {
              const y = worldToScreen({ x: 0, y: tick }, viewport).y;
              if (y < plotTop - 2 || y > groundY + 1) return null;
              return (
                <text key={`ly-${tick}`} x={plotLeft - 9} y={y + 4} textAnchor="end">
                  {formatTickValue(tick, yTickData.step)}
                </text>
              );
            })}
            {xTickData.ticks.map((tick) => {
              const x = worldToScreen({ x: tick, y: 0 }, viewport).x;
              if (x < plotLeft - 1 || x > plotRight + 2) return null;
              return (
                <text key={`lx-${tick}`} x={x} y={groundY + 19} textAnchor="middle">
                  {formatTickValue(tick, xTickData.step)}
                </text>
              );
            })}
            <text x={plotRight} y={groundY + 35} textAnchor="end" fill="#94A3B8" fontSize={11}>
              distance (m)
            </text>
            <text x={plotLeft} y={plotTop - 13} textAnchor="start" fill="#94A3B8" fontSize={11}>
              height (m)
            </text>
          </g>

          {/* Clipped scientific plot layer */}
          <g clipPath="url(#pp-lab-plot-clip)">
            {/* Launch pedestal when elevated */}
            {parameters.initialHeight > 0 && (
              <line
                x1={launchPt.x}
                y1={launchPt.y}
                x2={launchPt.x}
                y2={groundY}
                stroke="#64748B"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
            )}

            {/* Apex vertical guide */}
            {display.apexMarker && summary.maximumHeight > 0 && (
              <g>
                <line
                  x1={apexPt.x}
                  y1={apexPt.y}
                  x2={apexPt.x}
                  y2={groundY}
                  stroke="rgba(45, 212, 191, 0.38)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <circle cx={apexPt.x} cy={apexPt.y} r="3.5" fill="#2DD4BF" />
              </g>
            )}

            {/* Predicted parabolic trajectory */}
            {display.predictedTrajectory && predictedPath && (
              <path
                d={predictedPath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.2"
                strokeDasharray="6 5"
                strokeOpacity="0.72"
              />
            )}

            {/* Completed active motion trail */}
            {display.motionTrail && trailPath && (
              <path
                d={trailPath}
                fill="none"
                stroke="#67E8F9"
                strokeWidth="2.75"
                strokeLinecap="round"
              />
            )}

            {/* Launch angle arc (ready state, only when velocity > 0) */}
            {status === "ready" && parameters.initialVelocity > 0 && parameters.launchAngle > 0 && (
              <path
                d={`M ${launchPt.x + angleArcRadius} ${launchPt.y} A ${angleArcRadius} ${angleArcRadius} 0 0 0 ${angleArcEndX} ${angleArcEndY}`}
                fill="none"
                stroke="rgba(45, 212, 191, 0.78)"
                strokeWidth="1.5"
              />
            )}

            {/* Landing marker */}
            {display.landingMarker && summary.timeOfFlight > 0 && (
              <g>
                <circle
                  cx={landingPt.x}
                  cy={groundY}
                  r="4.5"
                  fill="#0B1220"
                  stroke="#38BDF8"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Gravity / acceleration vector */}
            {display.gravityVector && (
              <line
                x1={projPt.x}
                y1={projPt.y}
                x2={projPt.x}
                y2={projPt.y + gravityLen}
                stroke="#F87171"
                strokeWidth="2"
                markerEnd="url(#pp-arrow-gravity)"
              />
            )}

            {/* Velocity component vectors */}
            {display.velocityComponents && currentState.speed > 1e-6 && (
              <g strokeWidth="1.5" strokeDasharray="3 3">
                <line
                  x1={projPt.x}
                  y1={projPt.y}
                  x2={vEndX}
                  y2={projPt.y}
                  stroke="#93C5FD"
                />
                <line
                  x1={vEndX}
                  y1={projPt.y}
                  x2={vEndX}
                  y2={vEndY}
                  stroke="#5EEAD4"
                />
              </g>
            )}

            {/* Instantaneous velocity vector (during flight / paused / completed) */}
            {display.velocityVector && status !== "ready" && currentState.speed > 1e-6 && (
              <line
                x1={projPt.x}
                y1={projPt.y}
                x2={vEndX}
                y2={vEndY}
                stroke="#FBBF24"
                strokeWidth="2.2"
                markerEnd="url(#pp-arrow-velocity)"
              />
            )}

            {/* Draggable launch-vector control during ready state (hidden at zero speed to avoid misleading horizontal arrow) */}
            {status === "ready" && parameters.initialVelocity > 0 && (
              <g
                onPointerDown={handleVectorPointerDown}
                onPointerMove={handleVectorPointerMove}
                onPointerUp={finishVectorDrag}
                onPointerCancel={finishVectorDrag}
                style={{ cursor: isDraggingVector ? "grabbing" : "grab", touchAction: "none" }}
                role="presentation"
              >
                <line
                  x1={launchPt.x}
                  y1={launchPt.y}
                  x2={launchHandleEndX}
                  y2={launchHandleEndY}
                  stroke="#FBBF24"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  markerEnd="url(#pp-arrow-velocity)"
                />
                {/* Large transparent hit target around arrowhead */}
                <circle
                  cx={launchHandleEndX}
                  cy={launchHandleEndY}
                  r="18"
                  fill="transparent"
                />
                <circle
                  cx={launchHandleEndX}
                  cy={launchHandleEndY}
                  r={isDraggingVector ? 6 : 4}
                  fill="#FBBF24"
                  fillOpacity={isDraggingVector ? 0.45 : 0.25}
                />
              </g>
            )}

            {/* Stationary label for free fall / zero initial velocity */}
            {status === "ready" && parameters.initialVelocity === 0 && (
              <text
                x={launchPt.x + 14}
                y={launchPt.y + 4}
                fill="#E2E8F0"
                fontSize={annotationFontSize}
                fontFamily="var(--font-mono)"
              >
                v₀ = 0 m/s
              </text>
            )}

            {/* Launch origin anchor */}
            <circle
              cx={launchPt.x}
              cy={launchPt.y}
              r="3.5"
              fill="#CBD5E1"
              stroke="#0B1220"
              strokeWidth="1.5"
            />

            {/* Active projectile marker */}
            <circle
              cx={projPt.x}
              cy={projPt.y}
              r={isMobile ? 9 : 10}
              fill="#F97316"
              fillOpacity="0.22"
            />
            <circle
              cx={projPt.x}
              cy={projPt.y}
              r="5.5"
              fill="#F97316"
              stroke="#FFFFFF"
              strokeWidth="1.75"
            />
          </g>

          {/* Apex annotation (unclipped so it stays readable at top edge) */}
          {display.apexMarker && summary.maximumHeight > 0 && apexPt.x >= plotLeft && apexPt.x <= plotRight && (
            <text
              x={apexLabelX}
              y={apexLabelY}
              textAnchor="middle"
              fill="#5EEAD4"
              fontSize={annotationFontSize}
              fontFamily="var(--font-mono)"
            >
              H {formatScientific(summary.maximumHeight)} m
            </text>
          )}

          {/* Subtle vector legend when multiple vectors are active */}
          {showMultipleVectors && (
            <g transform={`translate(${plotRight - 148}, ${plotTop + 4})`} fontSize={11} fontFamily="var(--font-mono)">
              <rect x={0} y={-10} width={148} height={display.gravityVector ? 44 : 26} rx={6} fill="#0B1220" fillOpacity="0.72" stroke="#1E2D45" />
              <line x1={10} y1={2} x2={26} y2={2} stroke="#FBBF24" strokeWidth="2" />
              <text x={32} y={6} fill="#E2E8F0">velocity (v)</text>
              {display.gravityVector && (
                <>
                  <line x1={10} y1={20} x2={26} y2={20} stroke="#F87171" strokeWidth="2" />
                  <text x={32} y={24} fill="#E2E8F0">gravity (g)</text>
                </>
              )}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
