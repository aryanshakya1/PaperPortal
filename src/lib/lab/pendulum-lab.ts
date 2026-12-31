import { GRAVITY_PRESETS } from "@/lib/physics";
import {
  DEFAULT_PENDULUM_PARAMETERS,
  type PendulumParameters,
} from "@/lib/physics/pendulum";
import type { EnvironmentId, PlaybackSpeed, PlaybackStatus } from "./projectile-lab";

export interface PendulumDisplaySettings {
  readonly velocityVector: boolean;
  readonly weightVector: boolean;
  readonly tensionVector: boolean;
  readonly restoringForceVector: boolean;
  readonly motionPath: boolean;
  readonly angleAnnotation: boolean;
  readonly lengthAnnotation: boolean;
  readonly smallAngleOverlay: boolean;
}

export const DEFAULT_PENDULUM_DISPLAY: PendulumDisplaySettings = {
  velocityVector: true,
  weightVector: false,
  tensionVector: false,
  restoringForceVector: false,
  motionPath: true,
  angleAnnotation: true,
  lengthAnnotation: true,
  smallAngleOverlay: false,
} as const;

export interface PendulumLabState {
  readonly parameters: PendulumParameters;
  readonly environment: EnvironmentId;
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly loop: boolean;
  readonly display: PendulumDisplaySettings;
}

export const INITIAL_PENDULUM_LAB_STATE: PendulumLabState = {
  parameters: DEFAULT_PENDULUM_PARAMETERS,
  environment: "earth",
  status: "ready",
  elapsedTime: 0,
  playbackSpeed: 1,
  loop: false,
  display: DEFAULT_PENDULUM_DISPLAY,
};

export type PendulumLabAction =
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
  | { readonly type: "SET_ENVIRONMENT"; readonly environment: EnvironmentId }
  | {
      readonly type: "SET_PARAMETER";
      readonly field: keyof PendulumParameters;
      readonly value: number;
    }
  | { readonly type: "DRAG_ANGLE"; readonly angleDeg: number }
  | { readonly type: "RELEASE_FROM_ANGLE"; readonly angleDeg: number; readonly duration: number }
  | {
      readonly type: "LOAD_EXPERIMENT";
      readonly parameters: PendulumParameters;
      readonly environment: EnvironmentId;
    }
  | { readonly type: "TOGGLE_DISPLAY"; readonly key: keyof PendulumDisplaySettings };

export function resolvePendulumEnvironment(gravity: number): EnvironmentId {
  const tol = 1e-4;
  if (Math.abs(gravity - GRAVITY_PRESETS.earth.gravity) < tol) return "earth";
  if (Math.abs(gravity - GRAVITY_PRESETS.moon.gravity) < tol) return "moon";
  if (Math.abs(gravity - GRAVITY_PRESETS.mars.gravity) < tol) return "mars";
  if (Math.abs(gravity - GRAVITY_PRESETS.jupiter.gravity) < tol) return "jupiter";
  return "custom";
}

function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(time, duration);
}

/**
 * Pure state machine reducer for the interactive Simple Pendulum laboratory.
 */
export function pendulumLabReducer(
  state: PendulumLabState,
  action: PendulumLabAction
): PendulumLabState {
  switch (action.type) {
    case "RELEASE":
    case "REPLAY": {
      if (action.duration <= 0) {
        return { ...state, elapsedTime: 0, status: "completed" };
      }
      return { ...state, elapsedTime: 0, status: "running" };
    }

    case "PAUSE":
      return state.status === "running" ? { ...state, status: "paused" } : state;

    case "RESUME": {
      if (state.status !== "paused") return state;
      if (action.duration <= 0) {
        return { ...state, elapsedTime: 0, status: "completed" };
      }
      if (state.elapsedTime >= action.duration) {
        return { ...state, elapsedTime: 0, status: "running" };
      }
      return { ...state, status: "running" };
    }

    case "RESET_PLAYBACK":
      return { ...state, elapsedTime: 0, status: "ready" };

    case "RESET_PARAMETERS":
      return {
        ...state,
        parameters: DEFAULT_PENDULUM_PARAMETERS,
        environment: "earth",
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
      if (action.duration <= 0) {
        return { ...state, elapsedTime: 0, status: "completed" };
      }
      if (action.time >= action.duration) {
        if (state.loop) {
          return {
            ...state,
            elapsedTime: action.time % action.duration,
            status: "running",
          };
        }
        return {
          ...state,
          elapsedTime: action.duration,
          status: "completed",
        };
      }
      return {
        ...state,
        elapsedTime: clampTime(action.time, action.duration),
        status: "running",
      };
    }

    case "SET_SPEED":
      return { ...state, playbackSpeed: action.speed };

    case "TOGGLE_LOOP":
      return { ...state, loop: !state.loop };

    case "SET_ENVIRONMENT": {
      if (action.environment === "custom") {
        return { ...state, environment: "custom", elapsedTime: 0, status: "ready" };
      }
      const preset = GRAVITY_PRESETS[action.environment];
      return {
        ...state,
        environment: action.environment,
        parameters: { ...state.parameters, gravity: preset.gravity },
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "SET_PARAMETER": {
      const nextParameters: PendulumParameters = {
        ...state.parameters,
        [action.field]: action.value,
      };
      const nextEnv =
        action.field === "gravity"
          ? resolvePendulumEnvironment(action.value)
          : state.environment;
      return {
        ...state,
        parameters: nextParameters,
        environment: nextEnv,
        elapsedTime: 0,
        status: "ready",
      };
    }

    case "DRAG_ANGLE":
      return {
        ...state,
        parameters: {
          ...state.parameters,
          releaseAngle: action.angleDeg,
          initialAngularVelocity: 0,
        },
        elapsedTime: 0,
        status: "paused",
      };

    case "RELEASE_FROM_ANGLE": {
      const isZero = Math.abs(action.angleDeg) < 1e-6;
      return {
        ...state,
        parameters: {
          ...state.parameters,
          releaseAngle: action.angleDeg,
          initialAngularVelocity: 0,
        },
        elapsedTime: 0,
        status: isZero || action.duration <= 0 ? "completed" : "running",
      };
    }

    case "LOAD_EXPERIMENT":
      return {
        ...state,
        parameters: action.parameters,
        environment: action.environment,
        elapsedTime: 0,
        status: "ready",
      };

    case "TOGGLE_DISPLAY":
      return {
        ...state,
        display: {
          ...state.display,
          [action.key]: !state.display[action.key],
        },
      };
  }
}

/**
 * Returns the next lowest-point (equilibrium) crossing time after `currentTime`
 * within `duration`. For release from rest, crossings occur at (n + 0.5) * T/2.
 */
export function getNextLowestPointTime(
  currentTime: number,
  nonlinearPeriod: number,
  duration: number
): number {
  if (nonlinearPeriod <= 0 || duration <= 0) return 0;
  const eps = 1e-3;
  const halfPeriod = nonlinearPeriod / 2;
  const quarterPeriod = nonlinearPeriod / 4;
  // Crossings at quarterPeriod + k * halfPeriod
  const k = Math.max(0, Math.ceil((currentTime + eps - quarterPeriod) / halfPeriod));
  const next = quarterPeriod + k * halfPeriod;
  return next <= duration ? next : quarterPeriod;
}
