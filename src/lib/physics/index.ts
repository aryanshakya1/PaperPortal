export {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  PREVIEW_CONTROL_LIMITS,
  PROJECTILE_BOUNDS,
  TRAJECTORY_LIMITS,
} from "./constants";

export type {
  GravityPreset,
  GravityPresetId,
  ProjectileEnergy,
  ProjectileParameters,
  ProjectileState,
  ProjectileSummary,
  ValidationError,
  ValidationResult,
  Vector2D,
} from "./types";

export {
  assertFiniteTime,
  assertValidProjectileParameters,
  assertValidSampleCount,
  validateProjectileParameters,
  validateSampleCount,
} from "./validation";

export {
  calculateProjectileState,
  calculateProjectileSummary,
  degreesToRadians,
  radiansToDegrees,
} from "./projectile";

export {
  sampleProjectileTrajectory,
  type SampleTrajectoryOptions,
} from "./trajectory";
