"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChartLine, Globe, Play, Sigma } from "lucide-react";
import {
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
  type PendulumParameters,
} from "@/lib/physics/pendulum";
import {
  INITIAL_PENDULUM_LAB_STATE,
  getNextLowestPointTime,
  pendulumLabReducer,
  type PendulumDisplaySettings,
} from "@/lib/lab/pendulum-lab";
import type { EnvironmentId, PlaybackSpeed } from "@/lib/lab/projectile-lab";
import { parsePendulumTransferParams } from "@/lib/recognition/pendulum-transfer";
import type { LabSource } from "@/lib/recognition/lab-transfer";
import {
  PENDULUM_DISCOVERIES,
  buildPendulumDiscoveryScenarios,
  type PendulumDiscoveryId,
} from "@/lib/discovery/pendulum-discoveries";
import { useSimulationClock } from "@/hooks/useSimulationClock";
import { LabHeader } from "@/components/lab/LabHeader";
import { EnvironmentSelector } from "@/components/lab/EnvironmentSelector";
import { EnergyDistribution } from "@/components/lab/EnergyDistribution";
import { PendulumCanvas } from "./PendulumCanvas";
import { PendulumParameterPanel } from "./PendulumParameterPanel";
import { PendulumPlaybackBar } from "./PendulumPlaybackBar";
import { PendulumTelemetryBar } from "./PendulumTelemetryBar";
import { PendulumAssumptionsModal } from "./PendulumAssumptionsModal";
import { PendulumCompareWorkspace } from "./PendulumCompareWorkspace";
import { PendulumGraphsWorkspace } from "./PendulumGraphsWorkspace";
import { PendulumEquationInspector } from "./PendulumEquationInspector";
import { PendulumDiscoveries } from "./PendulumDiscoveries";
import { TutorPanel } from "@/components/tutor/TutorPanel";
import { useTutor } from "@/hooks/useTutor";
import type { PendulumTutorSnapshot, ValidatedExperimentAction } from "@/lib/tutor/types";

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

export function PendulumLabClient() {
  const searchParams = useSearchParams();
  const initialTransfer = useMemo(
    () => parsePendulumTransferParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [state, dispatch] = useReducer(pendulumLabReducer, INITIAL_PENDULUM_LAB_STATE, (base) => {
    if (!initialTransfer) return base;
    return pendulumLabReducer(base, {
      type: "LOAD_EXPERIMENT",
      parameters: initialTransfer.parameters,
      environment: initialTransfer.environment,
    });
  });

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("simulation");
  const [activeDiscoveryId, setActiveDiscoveryId] = useState<PendulumDiscoveryId | null>(null);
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

  // Precompute deterministic RK4 trajectory once per parameter change
  const trajectory = useMemo(
    () => generatePendulumTrajectory(state.parameters),
    [state.parameters]
  );

  const predictions = trajectory.predictions;
  const duration = trajectory.duration;

  const currentState = useMemo(
    () => samplePendulumStateAtTime(trajectory, state.elapsedTime),
    [trajectory, state.elapsedTime]
  );

  const handleTick = useCallback(
    (nextTime: number) => {
      dispatch({ type: "TICK", time: nextTime, duration });
    },
    [duration]
  );

  const handleVisibilityPause = useCallback(() => {
    dispatch({ type: "PAUSE" });
  }, []);

  useSimulationClock({
    status: workspaceMode === "compare" ? "paused" : state.status,
    elapsedTime: state.elapsedTime,
    timeOfFlight: duration,
    playbackSpeed: state.playbackSpeed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  useEffect(() => {
    const handleFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setIsCssExpanded(false);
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
    if (node && document.fullscreenEnabled && typeof node.requestFullscreen === "function") {
      try {
        await Promise.race([
          node.requestFullscreen(),
          new Promise<void>((resolve) => setTimeout(resolve, 150)),
        ]);
        if (document.fullscreenElement) return;
      } catch {
        // Fallback to CSS expanded mode
      }
    }
    setIsCssExpanded(true);
  }, [isCssExpanded]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable =
        tag === "input" || tag === "textarea" || tag === "select" || Boolean(target?.isContentEditable);

      if (event.key === "Escape" && isCssExpanded && !helpOpen) {
        setIsCssExpanded(false);
        return;
      }
      if (isEditable || helpOpen || workspaceMode === "compare") return;

      if (event.code === "Space" && tag !== "button" && tag !== "a") {
        event.preventDefault();
        if (hasValidationError || predictions.isStationary) return;
        if (state.status === "running") dispatch({ type: "PAUSE" });
        else if (state.status === "paused") dispatch({ type: "RESUME", duration });
        else if (state.status === "completed") dispatch({ type: "REPLAY", duration });
        else dispatch({ type: "RELEASE", duration });
      } else if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        dispatch({ type: "RESET_PLAYBACK" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [duration, hasValidationError, helpOpen, isCssExpanded, predictions.isStationary, state.status, workspaceMode]);

  const handleWorkspaceChange = (nextMode: WorkspaceMode) => {
    if (nextMode === "compare" && state.status === "running") {
      dispatch({ type: "PAUSE" });
    }
    if (nextMode !== "compare") {
      setActiveDiscoveryId(null);
    }
    setWorkspaceMode(nextMode);
  };

  const handleRunDiscovery = (id: PendulumDiscoveryId) => {
    if (id === "energy-conversion") {
      const lowest = getNextLowestPointTime(0, predictions.nonlinearPeriod, duration);
      dispatch({ type: "SEEK", time: lowest, duration });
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
    if (!activeDiscoveryId || activeDiscoveryId === "energy-conversion") return null;
    const meta = PENDULUM_DISCOVERIES.find((d) => d.id === activeDiscoveryId);
    if (!meta) return null;
    return {
      title: meta.title,
      observation: meta.observation,
      assumptionNote: meta.assumptionNote,
      scenarios: buildPendulumDiscoveryScenarios(activeDiscoveryId, state.parameters),
    };
  }, [activeDiscoveryId, state.parameters]);

  const handleParameterChange = useCallback(
    (field: keyof PendulumParameters, value: number) => {
      dispatch({ type: "SET_PARAMETER", field, value });
    },
    []
  );

  const handleEnvironmentSelect = useCallback((environment: EnvironmentId) => {
    dispatch({ type: "SET_ENVIRONMENT", environment });
  }, []);

  const handleToggleDisplay = useCallback((key: keyof PendulumDisplaySettings) => {
    dispatch({ type: "TOGGLE_DISPLAY", key });
  }, []);

  const handleSpeedChange = useCallback((speed: PlaybackSpeed) => {
    dispatch({ type: "SET_SPEED", speed });
  }, []);

  const handleDragAngle = useCallback((angleDeg: number) => {
    dispatch({ type: "DRAG_ANGLE", angleDeg });
  }, []);

  const handleReleaseFromAngle = useCallback(
    (angleDeg: number) => {
      const nextTraj = generatePendulumTrajectory({
        ...state.parameters,
        releaseAngle: angleDeg,
        initialAngularVelocity: 0,
      });
      dispatch({
        type: "RELEASE_FROM_ANGLE",
        angleDeg,
        duration: nextTraj.duration,
      });
    },
    [state.parameters]
  );

  const handleLowestPoint = useCallback(() => {
    const nextT = getNextLowestPointTime(state.elapsedTime, predictions.nonlinearPeriod, duration);
    dispatch({ type: "SEEK", time: nextT, duration });
  }, [duration, predictions.nonlinearPeriod, state.elapsedTime]);

  const playbackBar = (
    <PendulumPlaybackBar
      status={state.status}
      elapsedTime={state.elapsedTime}
      duration={duration}
      nonlinearPeriod={predictions.nonlinearPeriod}
      completedCycles={currentState.completedCycles}
      playbackSpeed={state.playbackSpeed}
      loop={state.loop}
      isStationary={predictions.isStationary}
      hasValidationError={hasValidationError}
      onRelease={() => dispatch({ type: "RELEASE", duration })}
      onPause={() => dispatch({ type: "PAUSE" })}
      onResume={() => dispatch({ type: "RESUME", duration })}
      onReplay={() => dispatch({ type: "REPLAY", duration })}
      onReset={() => dispatch({ type: "RESET_PLAYBACK" })}
      onSeek={(t) => dispatch({ type: "SEEK", time: t, duration })}
      onLowestPoint={handleLowestPoint}
      onToggleLoop={() => dispatch({ type: "TOGGLE_LOOP" })}
      onSpeedChange={handleSpeedChange}
      onAdjustParameters={expandedActive ? undefined : handleOpenMobileParameters}
    />
  );

  const [tutorUndoState, setTutorUndoState] = useState<{
    parameters: PendulumParameters;
    environment: EnvironmentId;
    appliedParamsKey: string;
  } | null>(null);

  const tutorSnapshot: PendulumTutorSnapshot = useMemo(
    () => ({
      lab: "pendulum",
      workspace: workspaceMode,
      environment: state.environment,
      parameters: {
        length: state.parameters.length,
        releaseAngle: state.parameters.releaseAngle,
        mass: state.parameters.mass,
        gravity: state.parameters.gravity,
        initialAngularVelocity: state.parameters.initialAngularVelocity ?? 0,
      },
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

  const currentPendulumKey = `${state.environment}|${state.parameters.length}|${state.parameters.releaseAngle}|${state.parameters.mass}|${state.parameters.gravity}|${state.parameters.initialAngularVelocity ?? 0}`;

  const handleApplyTutorExperiment = useCallback(
    (action: ValidatedExperimentAction) => {
      if (action.patch.lab !== "pendulum") return false;
      const nextEnvironment: EnvironmentId =
        action.patch.nextEnvironment ??
        (Math.abs(action.patch.nextParameters.gravity - state.parameters.gravity) > 1e-4
          ? "custom"
          : state.environment);
      const np = action.patch.nextParameters;
      setTutorUndoState({
        parameters: state.parameters,
        environment: state.environment,
        appliedParamsKey: `${nextEnvironment}|${np.length}|${np.releaseAngle}|${np.mass}|${np.gravity}|${np.initialAngularVelocity ?? 0}`,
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
    if (!tutorUndoState || tutorUndoState.appliedParamsKey !== currentPendulumKey) return;
    dispatch({
      type: "LOAD_EXPERIMENT",
      parameters: tutorUndoState.parameters,
      environment: tutorUndoState.environment,
    });
    setTutorUndoState(null);
  }, [tutorUndoState, currentPendulumKey]);

  const tutor = useTutor({
    snapshot: tutorSnapshot,
    onApplyExperiment: handleApplyTutorExperiment,
    onUndoExperiment: handleUndoTutorExperiment,
    canUndoExperiment:
      tutorUndoState !== null && tutorUndoState.appliedParamsKey === currentPendulumKey,
  });

  return (
    <div
      ref={rootRef}
      className={`flex min-h-screen flex-col bg-[var(--bg)] ${
        isCssExpanded ? "fixed inset-0 z-50 overflow-y-auto" : ""
      }`}
    >
      <LabHeader
        title="Simple Pendulum Lab"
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
          {!expandedActive && (
            <div ref={paramsContainerRef} className="order-2 scroll-mt-16 lg:order-1">
              <PendulumParameterPanel
                parameters={state.parameters}
                environment={state.environment}
                display={state.display}
                mobileOpen={mobileParamsOpen}
                onMobileOpenChange={setMobileParamsOpen}
                onParameterChange={handleParameterChange}
                onResetParameters={() => {
                  setActiveDiscoveryId(null);
                  dispatch({ type: "RESET_PARAMETERS" });
                }}
                onToggleDisplay={handleToggleDisplay}
                onValidationChange={setHasValidationError}
              />
            </div>
          )}

          <div className="order-1 flex min-w-0 flex-1 flex-col gap-3.5 lg:order-2">
            {loadedSource && (
              <div className="flex items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs text-emerald-900">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>
                  {loadedSource === "sample"
                    ? "Loaded from a sample sketch — adjust parameters anytime."
                    : "Loaded from your sketch — review and release when ready."}
                </span>
              </div>
            )}

            {/* Mobile 2×2, Tablet/Desktop horizontal workspace tabs */}
            <div
              role="tablist"
              aria-label="Pendulum laboratory workspace view"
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
              <PendulumCompareWorkspace
                baseParameters={state.parameters}
                activeDiscovery={activeDiscoveryOverlay}
                onClearDiscovery={() => setActiveDiscoveryId(null)}
              />
            ) : workspaceMode === "graphs" ? (
              <>
                <PendulumGraphsWorkspace
                  trajectory={trajectory}
                  currentState={currentState}
                  onSeek={(t) => dispatch({ type: "SEEK", time: t, duration })}
                />
                {playbackBar}
              </>
            ) : workspaceMode === "equations" ? (
              <>
                <PendulumEquationInspector
                  parameters={state.parameters}
                  predictions={predictions}
                  currentState={currentState}
                />
                {playbackBar}
              </>
            ) : (
              <>
                <EnvironmentSelector
                  activeEnvironment={state.environment}
                  activeGravity={state.parameters.gravity}
                  onSelect={handleEnvironmentSelect}
                />

                <PendulumCanvas
                  parameters={state.parameters}
                  predictions={predictions}
                  currentState={currentState}
                  environment={state.environment}
                  display={state.display}
                  isFullscreen={expandedActive}
                  onDragAngle={handleDragAngle}
                  onReleaseFromAngle={handleReleaseFromAngle}
                />

                {playbackBar}

                <PendulumTelemetryBar
                  predictions={predictions}
                  currentState={currentState}
                />

                {!expandedActive && (
                  <EnergyDistribution
                    energy={currentState.energy}
                    initialMechanicalEnergy={predictions.initialEnergy}
                  />
                )}
              </>
            )}

            {!expandedActive && (
              <PendulumDiscoveries
                activeDiscoveryId={activeDiscoveryId}
                onRunDiscovery={handleRunDiscovery}
              />
            )}
          </div>
        </div>
      </main>

      <PendulumAssumptionsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <TutorPanel tutor={tutor} snapshot={tutorSnapshot} labLabel="Simple Pendulum" />
    </div>
  );
}
