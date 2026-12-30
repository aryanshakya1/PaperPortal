import type { GravityPreset, GravityPresetId, ProjectileParameters } from "./types";

/**
 * Approximate reference gravitational acceleration magnitudes (m/s²)
 * for an idealized educational physics model.
 */
export const GRAVITY_PRESETS: Readonly<Record<GravityPresetId, GravityPreset>> = {
  earth: {
    id: "earth",
    name: "Earth",
    gravity: 9.81,
  },
  moon: {
    id: "moon",
    name: "Moon",
    gravity: 1.62,
  },
  mars: {
    id: "mars",
    name: "Mars",
    gravity: 3.71,
  },
  jupiter: {
    id: "jupiter",
    name: "Jupiter",
    gravity: 24.79,
  },
} as const;

/**
 * Default SI projectile parameters used across PaperPortal.
 */
export const DEFAULT_PROJECTILE_PARAMETERS: ProjectileParameters = {
  initialVelocity: 20,
  launchAngle: 45,
  initialHeight: 0,
  gravity: GRAVITY_PRESETS.earth.gravity,
  mass: 1,
} as const;

/**
 * Educational MVP input bounds enforced by runtime validation.
 * These are application limits rather than universal physical limits.
 */
export const PROJECTILE_BOUNDS = {
  initialVelocity: { min: 0, max: 200, unit: "m/s" },
  launchAngle: { min: 0, max: 90, unit: "degrees" },
  initialHeight: { min: 0, max: 1000, unit: "m" },
  gravity: { min: 0.1, max: 100, unit: "m/s²" },
  mass: { min: 0.01, max: 1000, unit: "kg" },
} as const;

/**
 * Trajectory sampling limits for deterministic curve generation.
 */
export const TRAJECTORY_LIMITS = {
  defaultSamples: 120,
  minSamples: 2,
  maxSamples: 2000,
} as const;

/**
 * Homepage preview slider bounds (intentionally narrower than engine bounds).
 */
export const PREVIEW_CONTROL_LIMITS = {
  minAngle: 10,
  maxAngle: 80,
  stepAngle: 1,
  minVelocity: 5,
  maxVelocity: 35,
  stepVelocity: 1,
} as const;
