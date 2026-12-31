import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  PROJECTILE_BOUNDS,
  calculateProjectileSummary,
  radiansToDegrees,
  type GravityPresetId,
  type ProjectileEnergy,
  type ProjectileParameters,
  type ProjectileSummary,
} from "@/lib/physics";
import type { ProjectileViewport } from "@/lib/visualization/coordinates";

export type EnvironmentId = GravityPresetId | "custom";

export type PlaybackStatus = "ready" | "running" | "paused" | "completed";

export type ViewportMode = "auto" | "fixed";

export const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 2, 4] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export interface EnvironmentOption {
  readonly id: EnvironmentId;
  readonly name: string;
  readonly gravity: number | null;
  readonly subtitle: string;
}

export const ENVIRONMENT_OPTIONS: readonly EnvironmentOption[] = [
  {
    id: "earth",
    name: "Earth",
    gravity: GRAVITY_PRESETS.earth.gravity,
    subtitle: "Standard surface gravity",
  },
  {
    id: "moon",
    name: "Moon",
    gravity: GRAVITY_PRESETS.moon.gravity,
    subtitle: "Low lunar gravity",
  },
  {
    id: "mars",
    name: "Mars",
    gravity: GRAVITY_PRESETS.mars.gravity,
    subtitle: "Red planet surface",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    gravity: GRAVITY_PRESETS.jupiter.gravity,
    subtitle: "Idealized reference plane",
  },
  {
    id: "custom",
    name: "Custom",
    gravity: null,
    subtitle: "User-defined gravity",
  },
] as const;

export interface DisplaySettings {
  readonly predictedTrajectory: boolean;
  readonly motionTrail: boolean;
  readonly coordinateGrid: boolean;
  readonly apexMarker: boolean;
  readonly landingMarker: boolean;
  readonly velocityVector: boolean;
  readonly velocityComponents: boolean;
  readonly gravityVector: boolean;
  readonly environmentArtwork: boolean;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  predictedTrajectory: true,
  motionTrail: true,
  coordinateGrid: true,
  apexMarker: true,
  landingMarker: true,
  velocityVector: true,
  velocityComponents: false,
  gravityVector: false,
  environmentArtwork: true,
} as const;

export interface ProjectileLabState {
  readonly parameters: ProjectileParameters;
  readonly environment: EnvironmentId;
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly viewportMode: ViewportMode;
  readonly display: DisplaySettings;
}

export const INITIAL_PROJECTILE_LAB_STATE: ProjectileLabState = {
  parameters: DEFAULT_PROJECTILE_PARAMETERS,
  environment: "earth",
  status: "ready",
  elapsedTime: 0,
  playbackSpeed: 1,
  viewportMode: "auto",
  display: DEFAULT_DISPLAY_SETTINGS,
};

export type ProjectileLabAction =
  | { readonly type: "LAUNCH"; readonly timeOfFlight: number }
  | { readonly type: "PAUSE" }
  | { readonly type: "RESUME"; readonly timeOfFlight: number }
  | { readonly type: "RELAUNCH"; readonly timeOfFlight: number }
  | { readonly type: "RESET_PLAYBACK" }
  | { readonly type: "RESET_PARAMETERS" }
  | { readonly type: "SEEK"; readonly time: number; readonly timeOfFlight: number }
  | { readonly type: "JUMP_TO_APEX"; readonly timeToApex: number; readonly timeOfFlight: number }
  | { readonly type: "TICK"; readonly time: number; readonly timeOfFlight: number }
  | { readonly type: "SET_SPEED"; readonly speed: PlaybackSpeed }
  | { readonly type: "SET_VIEWPORT_MODE"; readonly mode: ViewportMode }
  | { readonly type: "SET_ENVIRONMENT"; readonly environment: EnvironmentId }
  | {
      readonly type: "SET_PARAMETER";
      readonly field: keyof ProjectileParameters;
      readonly value: number;
    }
  | {
      readonly type: "SET_LAUNCH_VECTOR";
      readonly initialVelocity: number;
      readonly launchAngle: number;
    }
  | {
      readonly type: "LOAD_EXPERIMENT";
      readonly parameters: ProjectileParameters;
      readonly environment: EnvironmentId;
    }
  | { readonly type: "TOGGLE_DISPLAY"; readonly key: keyof DisplaySettings };

function resolveEnvironmentForGravity(gravity: number): EnvironmentId {
  const tolerance = 1e-6;
  if (Math.abs(gravity - GRAVITY_PRESETS.earth.gravity) < tolerance) return "earth";
  if (Math.abs(gravity - GRAVITY_PRESETS.moon.gravity) < tolerance) return "moon";
  if (Math.abs(gravity - GRAVITY_PRESETS.mars.gravity) < tolerance) return "mars";
  if (Math.abs(gravity - GRAVITY_PRESETS.jupiter.gravity) < tolerance) return "jupiter";
  return "custom";
}

function clampTime(time: number, timeOfFlight: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0;
  if (!Number.isFinite(timeOfFlight) || timeOfFlight <= 0) return 0;
  return Math.min(time, timeOfFlight);
}

/**
 * Pure state machine reducer for the interactive projectile motion laboratory.
 */
export function projectileLabReducer(
  state: ProjectileLabState,
  action: ProjectileLabAction
): ProjectileLabState {
  switch (action.type) {
    case "LAUNCH":
    case "RELAUNCH": {
      if (action.timeOfFlight <= 0) {
        return {
          ...state,
          elapsedTime: 0,
          status: "completed",
        };
      }
      return {
        ...state,
        elapsedTime: 0,
        status: "running",
      };
    }

    case "PAUSE": {
      if (state.status !== "running") return state;
      return {
        ...state,
        status: "paused",
      };
    }

    case "RESUME": {
      if (state.status !== "paused") return state;
      if (action.timeOfFlight <= 0) {
        return {
          ...state,
          elapsedTime: 0,
          status: "completed",
        };
      }
      if (state.elapsedTime >= action.timeOfFlight) {
        return {
          ...state,
          elapsedTime: 0,
          status: "running",
        };
      }
      return {
        ...state,
        status: "running",
      };
    }

    case "RESET_PLAYBACK": {
      return {
        ...state,
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "RESET_PARAMETERS": {
      return {
        ...state,
        parameters: DEFAULT_PROJECTILE_PARAMETERS,
        environment: "earth",
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "SEEK": {
      const clamped = clampTime(action.time, action.timeOfFlight);
      const nextStatus: PlaybackStatus =
        action.timeOfFlight <= 0 || clamped >= action.timeOfFlight
          ? "completed"
          : clamped === 0
          ? "ready"
          : "paused";

      return {
        ...state,
        elapsedTime: clamped,
        status: nextStatus,
      };
    }

    case "JUMP_TO_APEX": {
      const clamped = clampTime(action.timeToApex, action.timeOfFlight);
      return {
        ...state,
        elapsedTime: clamped,
        status: action.timeOfFlight <= 0 ? "completed" : "paused",
      };
    }

    case "TICK": {
      if (state.status !== "running") return state;
      const clamped = clampTime(action.time, action.timeOfFlight);
      const completed = action.timeOfFlight <= 0 || clamped >= action.timeOfFlight;
      return {
        ...state,
        elapsedTime: clamped,
        status: completed ? "completed" : "running",
      };
    }

    case "SET_SPEED": {
      return {
        ...state,
        playbackSpeed: action.speed,
      };
    }

    case "SET_VIEWPORT_MODE": {
      return {
        ...state,
        viewportMode: action.mode,
      };
    }

    case "SET_ENVIRONMENT": {
      if (action.environment === "custom") {
        return {
          ...state,
          environment: "custom",
          elapsedTime: 0,
          status: "ready",
        };
      }
      const preset = GRAVITY_PRESETS[action.environment];
      return {
        ...state,
        environment: action.environment,
        parameters: {
          ...state.parameters,
          gravity: preset.gravity,
        },
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "SET_PARAMETER": {
      const nextParameters: ProjectileParameters = {
        ...state.parameters,
        [action.field]: action.value,
      };
      const nextEnvironment =
        action.field === "gravity"
          ? resolveEnvironmentForGravity(action.value)
          : state.environment;

      return {
        ...state,
        parameters: nextParameters,
        environment: nextEnvironment,
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "SET_LAUNCH_VECTOR": {
      return {
        ...state,
        parameters: {
          ...state.parameters,
          initialVelocity: action.initialVelocity,
          launchAngle: action.launchAngle,
        },
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "LOAD_EXPERIMENT": {
      return {
        ...state,
        parameters: action.parameters,
        environment: action.environment,
        elapsedTime: 0,
        status: "ready",
        viewportMode: "auto",
      };
    }

    case "TOGGLE_DISPLAY": {
      return {
        ...state,
        display: {
          ...state.display,
          [action.key]: !state.display[action.key],
        },
      };
    }
  }
}

export interface EnergyDistributionResult {
  readonly kineticRatio: number;
  readonly potentialRatio: number;
  readonly kineticPercent: number;
  readonly potentialPercent: number;
  readonly referenceTotal: number;
}

/**
 * Computes bounded energy distribution ratios safely, including zero-energy cases.
 */
export function calculateEnergyDistribution(
  energy: ProjectileEnergy,
  initialMechanicalEnergy: number
): EnergyDistributionResult {
  const reference =
    Number.isFinite(initialMechanicalEnergy) && initialMechanicalEnergy > 0
      ? initialMechanicalEnergy
      : Number.isFinite(energy.total) && energy.total > 0
      ? energy.total
      : 0;

  if (reference <= 0) {
    return {
      kineticRatio: 0,
      potentialRatio: 0,
      kineticPercent: 0,
      potentialPercent: 0,
      referenceTotal: 0,
    };
  }

  const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(Math.max(v, 0), 1) : 0);
  const kineticRatio = clamp01(energy.kinetic / reference);
  const potentialRatio = clamp01(energy.potential / reference);

  return {
    kineticRatio,
    potentialRatio,
    kineticPercent: kineticRatio * 100,
    potentialPercent: potentialRatio * 100,
    referenceTotal: reference,
  };
}

/**
 * Explicit visual velocity-to-arrow-length mapping for the draggable launch vector.
 * Kept strictly separate from world-space metre displacement.
 */
export const LAUNCH_VECTOR_DISPLAY = {
  minPx: 34,
  maxPx: 140,
  minVelocity: 0,
  maxVelocity: 80,
} as const;

export function velocityToVectorLength(
  velocity: number,
  maxHandleVelocity: number = LAUNCH_VECTOR_DISPLAY.maxVelocity
): number {
  const clamped = Math.min(Math.max(velocity, 0), maxHandleVelocity);
  const ratio = maxHandleVelocity > 0 ? clamped / maxHandleVelocity : 0;
  return (
    LAUNCH_VECTOR_DISPLAY.minPx +
    ratio * (LAUNCH_VECTOR_DISPLAY.maxPx - LAUNCH_VECTOR_DISPLAY.minPx)
  );
}

/**
 * Maps a pointer offset relative to the launch origin in screen space
 * (`dx` right, `dy` down) into validated launch angle and initial velocity.
 */
export function vectorHandleToParams(
  dxScreen: number,
  dyScreen: number,
  maxHandleVelocity: number = LAUNCH_VECTOR_DISPLAY.maxVelocity
): { initialVelocity: number; launchAngle: number } {
  // Invert screen y so upward drag yields positive angle.
  const dx = Math.max(0, dxScreen);
  const dyUp = Math.max(0, -dyScreen);
  const rawLength = Math.hypot(dx, dyUp);

  if (!Number.isFinite(rawLength) || rawLength < 1e-6) {
    return {
      initialVelocity: 0,
      launchAngle: 0,
    };
  }

  const rawAngleDeg = radiansToDegrees(Math.atan2(dyUp, dx));
  const launchAngle = Math.round(
    Math.min(
      Math.max(rawAngleDeg, PROJECTILE_BOUNDS.launchAngle.min),
      PROJECTILE_BOUNDS.launchAngle.max
    )
  );

  const span = LAUNCH_VECTOR_DISPLAY.maxPx - LAUNCH_VECTOR_DISPLAY.minPx;
  const normalizedLength = Math.min(
    Math.max((rawLength - LAUNCH_VECTOR_DISPLAY.minPx) / span, 0),
    1
  );
  const mappedVelocity = normalizedLength * maxHandleVelocity;
  const initialVelocity = Number(
    Math.min(
      Math.max(mappedVelocity, PROJECTILE_BOUNDS.initialVelocity.min),
      PROJECTILE_BOUNDS.initialVelocity.max
    ).toFixed(1)
  );

  return {
    initialVelocity,
    launchAngle,
  };
}

/**
 * Checks whether any key point of a trajectory exceeds a given fixed viewport's world bounds.
 */
export function doesTrajectoryExceedViewport(
  parameters: ProjectileParameters,
  summary: ProjectileSummary,
  viewport: ProjectileViewport
): boolean {
  const eps = 1e-6;
  const maxX = Math.max(0, summary.horizontalRange, summary.apex.x);
  const maxY = Math.max(0, parameters.initialHeight, summary.maximumHeight, summary.apex.y);

  return (
    maxX > viewport.worldMaxX + eps ||
    maxY > viewport.worldMaxY + eps ||
    0 < viewport.worldMinX - eps
  );
}

/**
 * Formats signed/unsigned numbers without displaying "-0.00".
 */
export function formatScientific(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = Number(value.toFixed(decimals));
  const clean = Object.is(rounded, -0) || Math.abs(rounded) < 1e-12 ? 0 : rounded;
  return clean.toFixed(decimals);
}

/**
 * Helper used in tests and UI to compute the preview summary safely.
 */
export function getSafeSummary(parameters: ProjectileParameters): ProjectileSummary {
  return calculateProjectileSummary(parameters);
}
