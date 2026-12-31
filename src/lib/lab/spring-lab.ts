import {
  DEFAULT_SPRING_PARAMETERS,
  dampingRatioToCoefficient,
  type DampingRegime,
  type SpringParameters,
} from "@/lib/physics/spring";
import type { PlaybackSpeed, PlaybackStatus } from "./projectile-lab";

export type DampingPresetId = DampingRegime | "custom";

export const DAMPING_PRESETS: readonly {
  readonly id: DampingPresetId;
  readonly label: string;
  readonly shortLabel: string;
  readonly zeta: number | null;
  readonly color: string;
  readonly description: string;
}[] = [
  {
    id: "undamped",
    label: "Undamped",
    shortLabel: "Undamped",
    zeta: 0,
    color: "#60A5FA",
    description: "Oscillates continuously without mechanical energy loss.",
  },
  {
    id: "underdamped",
    label: "Underdamped",
    shortLabel: "Under",
    zeta: 0.2,
    color: "#2DD4BF",
    description: "Oscillates with progressively smaller amplitude.",
  },
  {
    id: "critical",
    label: "Critical",
    shortLabel: "Critical",
    zeta: 1,
    color: "#C4B5FD",
    description: "Returns rapidly toward equilibrium without repeated oscillations.",
  },
  {
    id: "overdamped",
    label: "Overdamped",
    shortLabel: "Over",
    zeta: 2,
    color: "#FB923C",
    description: "Returns gradually toward equilibrium without repeated oscillations.",
  },
  {
    id: "custom",
    label: "Custom",
    shortLabel: "Custom",
    zeta: null,
    color: "#38BDF8",
    description: "Custom damping coefficient.",
  },
];

export interface SpringDisplaySettings {
  readonly velocityVector: boolean;
  readonly springForceVector: boolean;
  readonly dampingForceVector: boolean;
  readonly netForceVector: boolean;
  readonly equilibriumMarker: boolean;
  readonly displacementAnnotation: boolean;
  readonly amplitudeEnvelope: boolean;
}

export const DEFAULT_SPRING_DISPLAY: SpringDisplaySettings = {
  velocityVector: true,
  springForceVector: true,
  dampingForceVector: false,
  netForceVector: false,
  equilibriumMarker: true,
  displacementAnnotation: true,
  amplitudeEnvelope: true,
} as const;

export interface SpringLabState {
  readonly parameters: SpringParameters;
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly loop: boolean;
  readonly display: SpringDisplaySettings;
}

export const INITIAL_SPRING_LAB_STATE: SpringLabState = {
  parameters: DEFAULT_SPRING_PARAMETERS,
  status: "ready",
  elapsedTime: 0,
  playbackSpeed: 1,
  loop: false,
  display: DEFAULT_SPRING_DISPLAY,
};

export type SpringLabAction =
  | { readonly type: "RELEASE"; readonly duration: number }
  | { readonly type: "PAUSE" }
  | { readonly type: "RESUME"; readonly duration: number }
  | { readonly type: "REPLAY"; readonly duration: number }
  | { readonly type: "RESET_PLAYBACK" }
  | { readonly type: "RESET_PARAMETERS" }
  | { readonly type: "SEEK"; readonly time: number; readonly duration: number }
  | { readonly type: "TICK"; readonly time: number; readonly duration: number }
  | { readonly type: "SET_SPEED"; readonly speed: PlaybackSpeed }
  | { readonly type: "TOGGLE_LOOP" }
  | { readonly type: "SET_DAMPING_PRESET"; readonly preset: DampingPresetId }
  | {
      readonly type: "SET_PARAMETER";
      readonly field: keyof SpringParameters;
      readonly value: number;
    }
  | { readonly type: "SET_DAMPING_RATIO"; readonly zeta: number }
  | { readonly type: "DRAG_DISPLACEMENT"; readonly displacement: number }
  | { readonly type: "RELEASE_FROM_DISPLACEMENT"; readonly displacement: number; readonly duration: number }
  | { readonly type: "LOAD_EXPERIMENT"; readonly parameters: SpringParameters }
  | { readonly type: "TOGGLE_DISPLAY"; readonly key: keyof SpringDisplaySettings };

function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(time, duration);
}

/**
 * Adaptive scientific percentage formatter for remaining/dissipated energy ratios.
 * Prevents small physically nonzero energies (e.g. 0.395%) from displaying as "0%"
 * and prevents values meaningfully below 100% from rounding to "100%".
 */
export function formatEnergyPercent(energyValue: number, initialEnergy: number): string {
  if (!Number.isFinite(energyValue) || !Number.isFinite(initialEnergy) || initialEnergy <= 1e-12) {
    return "—";
  }
  const pct = (energyValue / initialEnergy) * 100;
  if (pct <= 1e-12) return "0%";
  if (pct < 0.01) return "<0.01%";
  if (pct >= 100 - 1e-6) return "100%";
  if (pct > 99.9) return `${pct.toFixed(2)}%`;
  if (pct < 10) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

export function springLabReducer(state: SpringLabState, action: SpringLabAction): SpringLabState {
  switch (action.type) {
    case "RELEASE":
    case "REPLAY":
      return action.duration <= 0
        ? { ...state, elapsedTime: 0, status: "completed" }
        : { ...state, elapsedTime: 0, status: "running" };

    case "PAUSE":
      return state.status === "running" ? { ...state, status: "paused" } : state;

    case "RESUME":
      if (state.status !== "paused") return state;
      if (action.duration <= 0) return { ...state, elapsedTime: 0, status: "completed" };
      return state.elapsedTime >= action.duration
        ? { ...state, elapsedTime: 0, status: "running" }
        : { ...state, status: "running" };

    case "RESET_PLAYBACK":
      return { ...state, elapsedTime: 0, status: "ready" };

    case "RESET_PARAMETERS":
      return {
        ...state,
        parameters: DEFAULT_SPRING_PARAMETERS,
        elapsedTime: 0,
        status: "ready",
      };

    case "SEEK": {
      const clamped = clampTime(action.time, action.duration);
      const status: PlaybackStatus =
        action.duration <= 0 || clamped >= action.duration
          ? "completed"
          : clamped === 0
          ? "ready"
          : "paused";
      return { ...state, elapsedTime: clamped, status };
    }

    case "TICK": {
      if (state.status !== "running") return state;
      if (action.duration <= 0) return { ...state, elapsedTime: 0, status: "completed" };
      if (action.time >= action.duration) {
        return state.loop
          ? { ...state, elapsedTime: action.time % action.duration, status: "running" }
          : { ...state, elapsedTime: action.duration, status: "completed" };
      }
      return { ...state, elapsedTime: clampTime(action.time, action.duration), status: "running" };
    }

    case "SET_SPEED":
      return { ...state, playbackSpeed: action.speed };

    case "TOGGLE_LOOP":
      return { ...state, loop: !state.loop };

    case "SET_DAMPING_PRESET": {
      if (action.preset === "custom") return state;
      const meta = DAMPING_PRESETS.find((p) => p.id === action.preset);
      if (!meta || meta.zeta === null) return state;
      const nextC = dampingRatioToCoefficient(
        meta.zeta,
        state.parameters.mass,
        state.parameters.springConstant
      );
      return {
        ...state,
        parameters: { ...state.parameters, dampingCoefficient: nextC },
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "SET_PARAMETER":
      return {
        ...state,
        parameters: { ...state.parameters, [action.field]: action.value },
        elapsedTime: 0,
        status: "ready",
      };

    case "SET_DAMPING_RATIO": {
      const nextC = dampingRatioToCoefficient(
        action.zeta,
        state.parameters.mass,
        state.parameters.springConstant
      );
      return {
        ...state,
        parameters: { ...state.parameters, dampingCoefficient: nextC },
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "DRAG_DISPLACEMENT":
      return {
        ...state,
        parameters: {
          ...state.parameters,
          initialDisplacement: action.displacement,
          initialVelocity: 0,
        },
        elapsedTime: 0,
        status: "paused",
      };

    case "RELEASE_FROM_DISPLACEMENT": {
      const isZero = Math.abs(action.displacement) < 1e-6;
      return {
        ...state,
        parameters: {
          ...state.parameters,
          initialDisplacement: action.displacement,
          initialVelocity: 0,
        },
        elapsedTime: 0,
        status: isZero || action.duration <= 0 ? "completed" : "running",
      };
    }

    case "LOAD_EXPERIMENT":
      return {
        ...state,
        parameters: action.parameters,
        elapsedTime: 0,
        status: "ready",
      };

    case "TOGGLE_DISPLAY":
      return {
        ...state,
        display: { ...state.display, [action.key]: !state.display[action.key] },
      };
  }
}
