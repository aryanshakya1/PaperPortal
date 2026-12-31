"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChartLine, Globe, Play, Sigma } from "lucide-react";
import {
  calculateProjectileState,
  calculateProjectileSummary,
  type ProjectileParameters,
} from "@/lib/physics";
import {
  INITIAL_PROJECTILE_LAB_STATE,
  projectileLabReducer,
  type DisplaySettings,
  type EnvironmentId,
  type PlaybackSpeed,
  type ViewportMode,
} from "@/lib/lab/projectile-lab";
import { parseLabTransferParams, type LabSource } from "@/lib/recognition/lab-transfer";
import {
  DISCOVERIES,
  buildDiscoveryScenarios,
  type DiscoveryId,
} from "@/lib/discovery/discoveries";
import { useSimulationClock } from "@/hooks/useSimulationClock";
import { LabHeader } from "@/components/lab/LabHeader";
import { ParameterPanel } from "@/components/lab/ParameterPanel";
import { EnvironmentSelector } from "@/components/lab/EnvironmentSelector";
import { ProjectileCanvas } from "@/components/lab/ProjectileCanvas";
import { PlaybackBar } from "@/components/lab/PlaybackBar";
import { TelemetryBar } from "@/components/lab/TelemetryBar";
import { EnergyDistribution } from "@/components/lab/EnergyDistribution";
import { ModelAssumptionsModal } from "@/components/lab/ModelAssumptionsModal";
import { CompareWorldsWorkspace } from "@/components/lab/compare/CompareWorldsWorkspace";
import { ScientificGraphsWorkspace } from "@/components/lab/graphs/ScientificGraphsWorkspace";
import { EquationInspector } from "@/components/lab/equations/EquationInspector";
import { PhysicsDiscoveries } from "@/components/lab/discoveries/PhysicsDiscoveries";
import { TutorPanel } from "@/components/tutor/TutorPanel";
import { useTutor } from "@/hooks/useTutor";
import type { ProjectileTutorSnapshot, ValidatedExperimentAction } from "@/lib/tutor/types";

type WorkspaceMode = "simulation" | "compare" | "graphs" | "equations";

const WORKSPACE_TABS: readonly {
  readonly id: WorkspaceMode;
  readonly label: string;
  readonly icon: typeof Play;
}[] = [
  { id: "simulation", label: "Simulation", icon: Play },
  { id: "compare", label: "Compare Worlds", icon: Globe },
  { id: "graphs", label: "Graphs", icon: ChartLine },
  { id: "equations", label: "Equations", icon: Sigma },
];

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

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("simulation");
  const [activeDiscoveryId, setActiveDiscoveryId] = useState<DiscoveryId | null>(null);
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

  // Single-experiment clock pauses automatically while Compare Worlds uses its own shared clock.
  useSimulationClock({
    status: workspaceMode === "compare" ? "paused" : state.status,
    elapsedTime: state.elapsedTime,
    timeOfFlight: summary.timeOfFlight,
    playbackSpeed: state.playbackSpeed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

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

      if (isEditable || helpOpen || workspaceMode === "compare") return;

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
  }, [hasValidationError, helpOpen, isCssExpanded, state.status, summary.timeOfFlight, workspaceMode]);

  const handleWorkspaceChange = (nextMode: WorkspaceMode) => {
    if (nextMode === "compare" && state.status === "running") {
      dispatch({ type: "PAUSE" });
    }
    if (nextMode !== "compare") {
      setActiveDiscoveryId(null);
    }
    setWorkspaceMode(nextMode);
  };

  const handleRunDiscovery = (id: DiscoveryId) => {
    if (id === "energy-conservation") {
      dispatch({
        type: "JUMP_TO_APEX",
        timeToApex: summary.timeToApex,
        timeOfFlight: summary.timeOfFlight,
      });
      setActiveDiscoveryId(id);
      setWorkspaceMode("graphs");
      return;
    }

    if (state.status === "running") {
      dispatch({ type: "PAUSE" });
    }
    setActiveDiscoveryId(id);
    setWorkspaceMode("compare");
  };

  const activeDiscoveryOverlay = useMemo(() => {
    if (!activeDiscoveryId || activeDiscoveryId === "energy-conservation") return null;
    const meta = DISCOVERIES.find((d) => d.id === activeDiscoveryId);
    if (!meta) return null;
    return {
      id: meta.id,
      title: meta.title,
      observation: meta.observation,
      assumesLevelGround:
        meta.id === "complementary-angles" || meta.id === "maximum-range",
      scenarios: buildDiscoveryScenarios(activeDiscoveryId, state.parameters),
    };
  }, [activeDiscoveryId, state.parameters]);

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
    setActiveDiscoveryId(null);
    dispatch({ type: "RESET_PARAMETERS" });
  }, []);

  const [tutorUndoState, setTutorUndoState] = useState<{
    parameters: ProjectileParameters;
    environment: EnvironmentId;
    appliedParamsKey: string;
  } | null>(null);

  const tutorSnapshot: ProjectileTutorSnapshot = useMemo(
    () => ({
      lab: "projectile",
      workspace: workspaceMode,
      environment: state.environment,
      parameters: state.parameters,
      elapsedTime: state.elapsedTime,
      playbackStatus: state.status,
      activeDiscovery: activeDiscoveryId,
    }),
    [
      workspaceMode,
      state.environment,
      state.parameters,
      state.elapsedTime,
      state.status,
      activeDiscoveryId,
    ]
  );

  const currentProjectileKey = `${state.environment}|${state.parameters.initialVelocity}|${state.parameters.launchAngle}|${state.parameters.initialHeight}|${state.parameters.gravity}|${state.parameters.mass}`;

  const handleApplyTutorExperiment = useCallback(
    (action: ValidatedExperimentAction) => {
      if (action.patch.lab !== "projectile") return false;
      const nextEnvironment: EnvironmentId =
        action.patch.nextEnvironment ??
        (Math.abs(action.patch.nextParameters.gravity - state.parameters.gravity) > 1e-4
          ? "custom"
          : state.environment);
      const np = action.patch.nextParameters;
      setTutorUndoState({
        parameters: state.parameters,
        environment: state.environment,
        appliedParamsKey: `${nextEnvironment}|${np.initialVelocity}|${np.launchAngle}|${np.initialHeight}|${np.gravity}|${np.mass}`,
      });
      setActiveDiscoveryId(null);
      dispatch({
        type: "LOAD_EXPERIMENT",
        parameters: np,
        environment: nextEnvironment,
      });
      return true;
    },
    [state.parameters, state.environment]
  );

  const handleUndoTutorExperiment = useCallback(() => {
    if (!tutorUndoState || tutorUndoState.appliedParamsKey !== currentProjectileKey) return;
    dispatch({
      type: "LOAD_EXPERIMENT",
      parameters: tutorUndoState.parameters,
      environment: tutorUndoState.environment,
    });
    setTutorUndoState(null);
  }, [tutorUndoState, currentProjectileKey]);

  const tutor = useTutor({
    snapshot: tutorSnapshot,
    onApplyExperiment: handleApplyTutorExperiment,
    onUndoExperiment: handleUndoTutorExperiment,
    canUndoExperiment:
      tutorUndoState !== null && tutorUndoState.appliedParamsKey === currentProjectileKey,
  });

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
        onOpenTutor={tutor.toggle}
        tutorOpen={tutor.isOpen}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
        <div
          className={`flex flex-col gap-4 lg:gap-5 ${
            expandedActive ? "" : "lg:flex-row lg:items-start"
          }`}
        >
          {/* Parameter controls (shared across all workspace modes) */}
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

            {/* Laboratory workspace mode tabs */}
            <div
              role="tablist"
              aria-label="Laboratory workspace view"
              className="grid grid-cols-2 gap-1 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs sm:flex sm:flex-nowrap"
            >
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = workspaceMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleWorkspaceChange(tab.id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:justify-start sm:px-3 ${
                      active
                        ? "bg-[var(--accent)] text-white shadow-xs"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {workspaceMode === "compare" ? (
              <CompareWorldsWorkspace
                baseParameters={state.parameters}
                activeDiscovery={activeDiscoveryOverlay}
                onClearDiscovery={() => setActiveDiscoveryId(null)}
              />
            ) : workspaceMode === "graphs" ? (
              <>
                <ScientificGraphsWorkspace
                  parameters={state.parameters}
                  summary={summary}
                  currentState={currentState}
                  onSeek={(time) =>
                    dispatch({
                      type: "SEEK",
                      time,
                      timeOfFlight: summary.timeOfFlight,
                    })
                  }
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
              </>
            ) : workspaceMode === "equations" ? (
              <>
                <EquationInspector
                  parameters={state.parameters}
                  summary={summary}
                  currentState={currentState}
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
              </>
            ) : (
              <>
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
              </>
            )}

            {!expandedActive && (
              <PhysicsDiscoveries
                activeDiscoveryId={activeDiscoveryId}
                onRunDiscovery={handleRunDiscovery}
              />
            )}
          </div>
        </div>
      </main>

      <ModelAssumptionsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <TutorPanel tutor={tutor} snapshot={tutorSnapshot} labLabel="Projectile Motion" />
    </div>
  );
}
