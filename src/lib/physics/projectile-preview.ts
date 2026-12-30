/**
 * Compatibility adapter forwarding to the authoritative Phase 02 physics engine.
 * New code should import directly from `@/lib/physics` and `@/lib/visualization/coordinates`.
 */
export {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  PREVIEW_CONTROL_LIMITS,
  calculateProjectileState,
  calculateProjectileSummary,
  degreesToRadians,
  radiansToDegrees,
  sampleProjectileTrajectory,
  type ProjectileParameters,
  type ProjectileState,
  type ProjectileSummary,
  type Vector2D,
} from "./index";
