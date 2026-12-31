"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChartLine, GitCompare, Play, Sigma } from "lucide-react";
import {
  calculateSpringPredictions,
  evaluateSpringState,
  getNextSpringEquilibriumTime,
  type SpringParameters,
} from "@/lib/physics/spring";
import {
  INITIAL_SPRING_LAB_STATE,
  springLabReducer,
  type DampingPresetId,
  type SpringDisplaySettings,
} from "@/lib/lab/spring-lab";
import type { PlaybackSpeed } from "@/lib/lab/projectile-lab";
import { parseSpringTransferParams } from "@/lib/recognition/spring-transfer";
import type { LabSource } from "@/lib/recognition/lab-transfer";
import {
  SPRING_DISCOVERIES,
  buildSpringDiscoveryScenarios,
  type SpringDiscoveryId,
} from "@/lib/discovery/spring-discoveries";
import { useSimulationClock } from "@/hooks/useSimulationClock";
import { LabHeader } from "@/components/lab/LabHeader";
import { DampingPresetSelector } from "./DampingPresetSelector";
import { SpringCanvas } from "./SpringCanvas";
import { SpringParameterPanel } from "./SpringParameterPanel";
import { SpringPlaybackBar } from "./SpringPlaybackBar";
import { SpringTelemetryBar } from "./SpringTelemetryBar";
import { SpringEnergyBar } from "./SpringEnergyBar";
import { SpringCompareWorkspace } from "./SpringCompareWorkspace";
import { SpringGraphsWorkspace } from "./SpringGraphsWorkspace";
import { SpringEquationInspector } from "./SpringEquationInspector";
import { SpringDiscoveries } from "./SpringDiscoveries";
import { SpringAssumptionsModal } from "./SpringAssumptionsModal";
import { TutorPanel } from "@/components/tutor/TutorPanel";
import { useTutor } from "@/hooks/useTutor";
import type { SpringTutorSnapshot, ValidatedExperimentAction } from "@/lib/tutor/types";

type WorkspaceMode = "simulation" | "compare" | "graphs" | "equations";

const TABS: readonly { id: WorkspaceMode; label: string; shortLabel: string; icon: typeof Play }[] = [
  { id: "simulation", label: "Simulation", shortLabel: "Simulation", icon: Play },
  { id: "compare", label: "Compare Damping", shortLabel: "Compare", icon: GitCompare },
  { id: "graphs", label: "Graphs", shortLabel: "Graphs", icon: ChartLine },
  { id: "equations", label: "Equations", shortLabel: "Equations", icon: Sigma },
];

export function SpringLabClient() {
  const searchParams = useSearchParams();
  const initialTransfer = useMemo(
    () => parseSpringTransferParams(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [state, dispatch] = useReducer(springLabReducer, INITIAL_SPRING_LAB_STATE, (base) => {
    if (!initialTransfer) return base;
    return springLabReducer(base, {
      type: "LOAD_EXPERIMENT",
      parameters: initialTransfer.parameters,
    });
  });

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("simulation");
  const [activeDiscoveryId, setActiveDiscoveryId] = useState<SpringDiscoveryId | null>(null);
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

  const predictions = useMemo(
    () => calculateSpringPredictions(state.parameters),
    [state.parameters]
  );

  const currentState = useMemo(
    () => evaluateSpringState(state.parameters, state.elapsedTime, predictions),
    [state.parameters, state.elapsedTime, predictions]
  );

  const duration = predictions.observationWindow;
  const isOscillatory = predictions.regime === "undamped" || predictions.regime === "underdamped";

  const handleTick = useCallback(
    (nextTime: number) => dispatch({ type: "TICK", time: nextTime, duration }),
    [duration]
  );

  const handleVisibilityPause = useCallback(() => dispatch({ type: "PAUSE" }), []);

  useSimulationClock({
    status: workspaceMode === "compare" ? "paused" : state.status,
    elapsedTime: state.elapsedTime,
    timeOfFlight: duration,
    playbackSpeed: state.playbackSpeed,
    onTick: handleTick,
    onVisibilityPause: handleVisibilityPause,
  });

  useEffect(() => {
    const onFs = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setIsCssExpanded(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCssExpanded && !helpOpen) {
        setIsCssExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [helpOpen, isCssExpanded]);

  const handleOpenMobileParams = useCallback(() => {
    setMobileParamsOpen(true);
    requestAnimationFrame(() => {
      paramsContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const handleRunDiscovery = (id: SpringDiscoveryId) => {
    if (id === "energy-exchange") {
      const eqT = getNextSpringEquilibriumTime(state.parameters, 0, duration);
      if (eqT !== null) dispatch({ type: "SEEK", time: eqT, duration });
      setActiveDiscoveryId(id);
      setWorkspaceMode("graphs");
      return;
    }
    if (id === "phase-space-spiral") {
      if (state.status === "running") dispatch({ type: "PAUSE" });
      setActiveDiscoveryId(id);
      setWorkspaceMode("graphs");
      return;
    }
    if (state.status === "running") dispatch({ type: "PAUSE" });
    setActiveDiscoveryId(id);
    setWorkspaceMode("compare");
  };

  const activeDiscoveryOverlay = useMemo(() => {
    if (!activeDiscoveryId || activeDiscoveryId === "energy-exchange" || activeDiscoveryId === "phase-space-spiral") {
      return null;
    }
    const meta = SPRING_DISCOVERIES.find((d) => d.id === activeDiscoveryId);
    if (!meta) return null;
    return {
      title: meta.title,
      observation: meta.observation,
      scenarios: buildSpringDiscoveryScenarios(activeDiscoveryId, state.parameters),
    };
  }, [activeDiscoveryId, state.parameters]);

  const playbackBar = (
    <SpringPlaybackBar
      status={state.status}
      elapsedTime={state.elapsedTime}
      duration={duration}
      completedCycles={currentState.completedCycles}
      isOscillatory={isOscillatory}
      isStationary={predictions.isStationary}
      playbackSpeed={state.playbackSpeed}
      loop={state.loop}
      hasValidationError={hasValidationError}
      onRelease={() => dispatch({ type: "RELEASE", duration })}
      onPause={() => dispatch({ type: "PAUSE" })}
      onResume={() => dispatch({ type: "RESUME", duration })}
      onReplay={() => dispatch({ type: "REPLAY", duration })}
      onReset={() => dispatch({ type: "RESET_PLAYBACK" })}
      onSeek={(t) => dispatch({ type: "SEEK", time: t, duration })}
      onEquilibriumSeek={() => {
        const nextT = getNextSpringEquilibriumTime(state.parameters, state.elapsedTime, duration);
        if (nextT !== null) dispatch({ type: "SEEK", time: nextT, duration });
      }}
      onToggleLoop={() => dispatch({ type: "TOGGLE_LOOP" })}
      onSpeedChange={(speed: PlaybackSpeed) => dispatch({ type: "SET_SPEED", speed })}
      onAdjustParameters={expandedActive ? undefined : handleOpenMobileParams}
    />
  );

  const [tutorUndoState, setTutorUndoState] = useState<{
    parameters: SpringParameters;
    appliedParamsKey: string;
  } | null>(null);

  const tutorSnapshot: SpringTutorSnapshot = useMemo(
    () => ({
      lab: "spring",
      workspace: workspaceMode,
      parameters: state.parameters,
      elapsedTime: state.elapsedTime,
      playbackStatus: state.status,
      activeDiscovery: activeDiscoveryId,
    }),
    [workspaceMode, state.parameters, state.elapsedTime, state.status, activeDiscoveryId]
  );

  const currentSpringKey = `${state.parameters.mass}|${state.parameters.springConstant}|${state.parameters.initialDisplacement}|${state.parameters.initialVelocity}|${state.parameters.dampingCoefficient}`;

  const handleApplyTutorExperiment = useCallback(
    (action: ValidatedExperimentAction) => {
      if (action.patch.lab !== "spring") return false;
      const np = action.patch.nextParameters;
      setTutorUndoState({
        parameters: state.parameters,
        appliedParamsKey: `${np.mass}|${np.springConstant}|${np.initialDisplacement}|${np.initialVelocity}|${np.dampingCoefficient}`,
      });
      setActiveDiscoveryId(null);
      dispatch({
        type: "LOAD_EXPERIMENT",
        parameters: np,
      });
      return true;
    },
    [state.parameters]
  );

  const handleUndoTutorExperiment = useCallback(() => {
    if (!tutorUndoState || tutorUndoState.appliedParamsKey !== currentSpringKey) return;
    dispatch({
      type: "LOAD_EXPERIMENT",
      parameters: tutorUndoState.parameters,
    });
    setTutorUndoState(null);
  }, [tutorUndoState, currentSpringKey]);

  const tutor = useTutor({
    snapshot: tutorSnapshot,
    onApplyExperiment: handleApplyTutorExperiment,
    onUndoExperiment: handleUndoTutorExperiment,
    canUndoExperiment:
      tutorUndoState !== null && tutorUndoState.appliedParamsKey === currentSpringKey,
  });

  return (
    <div
      ref={rootRef}
      className={`flex min-h-screen flex-col bg-[var(--bg)] ${
        isCssExpanded ? "fixed inset-0 z-50 overflow-y-auto" : ""
      }`}
    >
      <LabHeader
        title="Spring-Mass Lab"
        isFullscreen={expandedActive}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenTutor={tutor.toggle}
        tutorOpen={tutor.isOpen}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-5 lg:px-6 lg:py-5">
        <div className={`flex flex-col gap-4 lg:gap-5 ${expandedActive ? "" : "lg:flex-row lg:items-start"}`}>
          {!expandedActive && (
            <div ref={paramsContainerRef} className="order-2 scroll-mt-16 lg:order-1">
              <SpringParameterPanel
                parameters={state.parameters}
                dampingRatio={predictions.dampingRatio}
                display={state.display}
                mobileOpen={mobileParamsOpen}
                onMobileOpenChange={setMobileParamsOpen}
                onParameterChange={(field: keyof SpringParameters, value: number) =>
                  dispatch({ type: "SET_PARAMETER", field, value })
                }
                onDampingRatioChange={(zeta: number) =>
                  dispatch({ type: "SET_DAMPING_RATIO", zeta })
                }
                onResetParameters={() => {
                  setActiveDiscoveryId(null);
                  dispatch({ type: "RESET_PARAMETERS" });
                }}
                onToggleDisplay={(key: keyof SpringDisplaySettings) =>
                  dispatch({ type: "TOGGLE_DISPLAY", key })
                }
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

            {/* Mobile 2×2, Tablet/Desktop horizontal tabs */}
            <div
              role="tablist"
              aria-label="Spring-mass laboratory workspace view"
              className="grid grid-cols-2 gap-1 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs sm:flex sm:flex-nowrap"
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = workspaceMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (tab.id === "compare" && state.status === "running") {
                        dispatch({ type: "PAUSE" });
                      }
                      if (tab.id !== "compare") setActiveDiscoveryId(null);
                      setWorkspaceMode(tab.id);
                    }}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:justify-start sm:px-3 ${
                      active
                        ? "bg-[var(--accent)] text-white shadow-xs"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden truncate sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {workspaceMode === "compare" ? (
              <SpringCompareWorkspace
                baseParameters={state.parameters}
                activeDiscovery={activeDiscoveryOverlay}
                onClearDiscovery={() => setActiveDiscoveryId(null)}
              />
            ) : workspaceMode === "graphs" ? (
              <>
                <SpringGraphsWorkspace
                  parameters={state.parameters}
                  predictions={predictions}
                  currentState={currentState}
                  showEnvelope={state.display.amplitudeEnvelope}
                  onSeek={(t) => dispatch({ type: "SEEK", time: t, duration })}
                />
                {playbackBar}
              </>
            ) : workspaceMode === "equations" ? (
              <>
                <SpringEquationInspector
                  parameters={state.parameters}
                  predictions={predictions}
                  currentState={currentState}
                />
                {playbackBar}
              </>
            ) : (
              <>
                <DampingPresetSelector
                  activeRegime={predictions.regime}
                  dampingRatio={predictions.dampingRatio}
                  dampingCoefficient={state.parameters.dampingCoefficient}
                  onSelect={(preset: DampingPresetId) =>
                    dispatch({ type: "SET_DAMPING_PRESET", preset })
                  }
                />

                <SpringCanvas
                  parameters={state.parameters}
                  predictions={predictions}
                  currentState={currentState}
                  display={state.display}
                  isFullscreen={expandedActive}
                  onDragDisplacement={(d) => dispatch({ type: "DRAG_DISPLACEMENT", displacement: d })}
                  onReleaseFromDisplacement={(d) => {
                    const nextPred = calculateSpringPredictions({
                      ...state.parameters,
                      initialDisplacement: d,
                      initialVelocity: 0,
                    });
                    dispatch({
                      type: "RELEASE_FROM_DISPLACEMENT",
                      displacement: d,
                      duration: nextPred.observationWindow,
                    });
                  }}
                />

                {playbackBar}

                <SpringTelemetryBar
                  predictions={predictions}
                  currentState={currentState}
                />

                {!expandedActive && <SpringEnergyBar energy={currentState.energy} />}
              </>
            )}

            {!expandedActive && (
              <SpringDiscoveries
                activeDiscoveryId={activeDiscoveryId}
                onRunDiscovery={handleRunDiscovery}
              />
            )}
          </div>
        </div>
      </main>

      <SpringAssumptionsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <TutorPanel tutor={tutor} snapshot={tutorSnapshot} labLabel="Spring-Mass Oscillator" />
    </div>
  );
}
