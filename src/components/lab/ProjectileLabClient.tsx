"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  calculateProjectileState,
  calculateProjectileSummary,
  type ProjectileParameters,
} from "@/lib/physics";
import { parseLabTransferParams, type LabSource } from "@/lib/recognition/lab-transfer";
import {
  INITIAL_PROJECTILE_LAB_STATE,
  projectileLabReducer,
  type DisplaySettings,
  type EnvironmentId,
  type PlaybackSpeed,
  type ViewportMode,
} from "@/lib/lab/projectile-lab";
import { useSimulationClock } from "@/hooks/useSimulationClock";
import { LabHeader } from "@/components/lab/LabHeader";
import { ParameterPanel } from "@/components/lab/ParameterPanel";
import { EnvironmentSelector } from "@/components/lab/EnvironmentSelector";
import { ProjectileCanvas } from "@/components/lab/ProjectileCanvas";
import { PlaybackBar } from "@/components/lab/PlaybackBar";
import { TelemetryBar } from "@/components/lab/TelemetryBar";
import { EnergyDistribution } from "@/components/lab/EnergyDistribution";
import { ModelAssumptionsModal } from "@/components/lab/ModelAssumptionsModal";

export function ProjectileLabClient() {
  const searchParams = useSearchParams();
  const initialTransfer = useMemo(
    () => parseLabTransferParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [state, dispatch] = useReducer(projectileLabReducer, INITIAL_PROJECTILE_LAB_STATE, (base) => {
    if (!initialTransfer) return base;
    return projectileLabReducer(base, {
      type: "LOAD_EXPERIMENT",
      parameters: initialTransfer.parameters,
      environment: initialTransfer.environment,
    });
  });

  const [loadedSource] = useState<LabSource | null>(
    initialTransfer && initialTransfer.source !== "manual" ? initialTransfer.source : null
  );
  const [hasValidationError, setHasValidationError] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCssExpanded, setIsCssExpanded] = useState(false);
  const [mobileParamsOpen, setMobileParamsOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const paramsContainerRef = useRef<HTMLDivElement | null>(null);

  const handleOpenMobileParameters = useCallback(() => {
    setMobileParamsOpen(true);
    requestAnimationFrame(() => {
      paramsContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const summary = useMemo(
    () => calculateProjectileSummary(state.parameters),
    [state.parameters]
  );

  const currentState = useMemo(
    () => calculateProjectileState(state.parameters, state.elapsedTime),
    [state.parameters, state.elapsedTime]
  );

  const handleTick = useCallback(
    (nextTime: number) => {
      dispatch({ type: "TICK", time: nextTime, timeOfFlight: summary.timeOfFlight });
    },
    [summary.timeOfFlight]
  );

  const handleVisibilityPause = useCallback(() => {
    dispatch({ type: "PAUSE" });
  }, []);

  useSimulationClock({
    status: state.status,
    elapsedTime: state.elapsedTime,
    timeOfFlight: summary.timeOfFlight,
    playbackSpeed: state.playbackSpeed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  // Track native fullscreen changes and sync state cleanly.
  useEffect(() => {
    const handleFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        setIsCssExpanded(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const expandedActive = isFullscreen || isCssExpanded;

  const handleToggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsFullscreen(false);
      }
      setIsCssExpanded(false);
      return;
    }

    if (isCssExpanded) {
      setIsCssExpanded(false);
      return;
    }

    const node = rootRef.current;
    if (
      node &&
      document.fullscreenEnabled &&
      typeof node.requestFullscreen === "function"
    ) {
      try {
        await Promise.race([
          node.requestFullscreen(),
          new Promise<void>((resolve) => setTimeout(resolve, 150)),
        ]);
        if (document.fullscreenElement) return;
      } catch {
        // Fallback to CSS expanded mode if browser denies native fullscreen.
      }
    }
    setIsCssExpanded(true);
  }, [isCssExpanded]);

  // Keyboard shortcuts: Space (play/pause), R (reset), Escape (exit expanded mode).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        Boolean(target?.isContentEditable);

      if (event.key === "Escape" && isCssExpanded && !helpOpen) {
        setIsCssExpanded(false);
        return;
      }

      if (isEditable || helpOpen) return;

      if (event.code === "Space" && tag !== "button" && tag !== "a") {
        event.preventDefault();
        if (hasValidationError) return;
        if (state.status === "running") {
          dispatch({ type: "PAUSE" });
        } else if (state.status === "paused") {
          dispatch({ type: "RESUME", timeOfFlight: summary.timeOfFlight });
        } else if (state.status === "completed") {
          dispatch({ type: "RELAUNCH", timeOfFlight: summary.timeOfFlight });
        } else {
          dispatch({ type: "LAUNCH", timeOfFlight: summary.timeOfFlight });
        }
      } else if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        dispatch({ type: "RESET_PLAYBACK" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasValidationError, helpOpen, isCssExpanded, state.status, summary.timeOfFlight]);

  const handleParameterChange = useCallback(
    (field: keyof ProjectileParameters, value: number) => {
      dispatch({ type: "SET_PARAMETER", field, value });
    },
    []
  );

  const handleEnvironmentSelect = useCallback((environment: EnvironmentId) => {
    dispatch({ type: "SET_ENVIRONMENT", environment });
  }, []);

  const handleLaunchVectorChange = useCallback(
    (initialVelocity: number, launchAngle: number) => {
      dispatch({ type: "SET_LAUNCH_VECTOR", initialVelocity, launchAngle });
    },
    []
  );

  const handleToggleDisplay = useCallback((key: keyof DisplaySettings) => {
    dispatch({ type: "TOGGLE_DISPLAY", key });
  }, []);

  const handleViewportModeChange = useCallback((mode: ViewportMode) => {
    dispatch({ type: "SET_VIEWPORT_MODE", mode });
  }, []);

  const handleSpeedChange = useCallback((speed: PlaybackSpeed) => {
    dispatch({ type: "SET_SPEED", speed });
  }, []);

  const handleResetParameters = useCallback(() => {
    dispatch({ type: "RESET_PARAMETERS" });
  }, []);

  return (
    <div
      ref={rootRef}
      className={`flex min-h-screen flex-col bg-[var(--bg)] ${
        isCssExpanded ? "fixed inset-0 z-50 overflow-y-auto" : ""
      }`}
    >
      <LabHeader
        isFullscreen={expandedActive}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
        <div
          className={`flex flex-col gap-4 lg:gap-5 ${
            expandedActive ? "" : "lg:flex-row lg:items-start"
          }`}
        >
          {/* Parameter controls (collapsible on mobile, hidden in fullscreen presentation) */}
          {!expandedActive && (
            <div ref={paramsContainerRef} className="order-2 scroll-mt-16 lg:order-1">
              <ParameterPanel
                parameters={state.parameters}
                environment={state.environment}
                display={state.display}
                mobileOpen={mobileParamsOpen}
                onMobileOpenChange={setMobileParamsOpen}
                onParameterChange={handleParameterChange}
                onResetParameters={handleResetParameters}
                onToggleDisplay={handleToggleDisplay}
                onValidationChange={setHasValidationError}
              />
            </div>
          )}

          {/* Primary scientific workspace */}
          <div className="order-1 flex min-w-0 flex-1 flex-col gap-3.5 lg:order-2">
            {loadedSource && (
              <div className="flex items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs text-emerald-900">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>
                  {loadedSource === "sample"
                    ? "Loaded from sample sketch — adjust parameters anytime."
                    : "Loaded from sketch — review and launch when ready."}
                </span>
              </div>
            )}
            <EnvironmentSelector
              activeEnvironment={state.environment}
              activeGravity={state.parameters.gravity}
              onSelect={handleEnvironmentSelect}
            />

            <ProjectileCanvas
              parameters={state.parameters}
              summary={summary}
              currentState={currentState}
              environment={state.environment}
              status={state.status}
              elapsedTime={state.elapsedTime}
              display={state.display}
              viewportMode={state.viewportMode}
              onViewportModeChange={handleViewportModeChange}
              onLaunchVectorChange={handleLaunchVectorChange}
              isFullscreen={expandedActive}
            />

            <PlaybackBar
              status={state.status}
              elapsedTime={state.elapsedTime}
              timeOfFlight={summary.timeOfFlight}
              timeToApex={summary.timeToApex}
              playbackSpeed={state.playbackSpeed}
              hasValidationError={hasValidationError}
              onLaunch={() =>
                dispatch({ type: "LAUNCH", timeOfFlight: summary.timeOfFlight })
              }
              onPause={() => dispatch({ type: "PAUSE" })}
              onResume={() =>
                dispatch({ type: "RESUME", timeOfFlight: summary.timeOfFlight })
              }
              onRelaunch={() =>
                dispatch({ type: "RELAUNCH", timeOfFlight: summary.timeOfFlight })
              }
              onReset={() => dispatch({ type: "RESET_PLAYBACK" })}
              onSeek={(time) =>
                dispatch({
                  type: "SEEK",
                  time,
                  timeOfFlight: summary.timeOfFlight,
                })
              }
              onJumpToApex={() =>
                dispatch({
                  type: "JUMP_TO_APEX",
                  timeToApex: summary.timeToApex,
                  timeOfFlight: summary.timeOfFlight,
                })
              }
              onSpeedChange={handleSpeedChange}
              onAdjustParameters={expandedActive ? undefined : handleOpenMobileParameters}
            />

            <TelemetryBar summary={summary} currentState={currentState} />

            {!expandedActive && (
              <EnergyDistribution
                energy={currentState.energy}
                initialMechanicalEnergy={summary.initialMechanicalEnergy}
              />
            )}
          </div>
        </div>
      </main>

      <ModelAssumptionsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
