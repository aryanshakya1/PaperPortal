/**
 * Two-dimensional vector in SI units.
 * Positive x points right; positive y points upward.
 */
export interface Vector2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Input parameters for an idealized 2D projectile motion simulation.
 */
export interface ProjectileParameters {
  /** Initial launch speed in metres per second (m/s). Range: [0, 200]. */
  readonly initialVelocity: number;
  /** Launch angle above the horizontal in degrees. Range: [0, 90]. */
  readonly launchAngle: number;
  /** Initial vertical elevation above ground (y = 0) in metres (m). Range: [0, 1000]. */
  readonly initialHeight: number;
  /** Positive magnitude of gravitational acceleration in m/s². Range: [0.1, 100]. */
  readonly gravity: number;
  /** Projectile mass in kilograms (kg). Range: [0.01, 1000]. */
  readonly mass: number;
}

/**
 * Mechanical energy breakdown at an instant in time, in joules (J).
 * Ground level (y = 0) is the zero reference for gravitational potential energy.
 */
export interface ProjectileEnergy {
  /** Kinetic energy 0.5 * m * speed² (J). */
  readonly kinetic: number;
  /** Gravitational potential energy m * g * y (J). */
  readonly potential: number;
  /** Total mechanical energy kinetic + potential (J). */
  readonly total: number;
}

/**
 * Instantaneous kinematic and energy state of a projectile.
 */
export interface ProjectileState {
  /** Elapsed time since launch in seconds (s). */
  readonly time: number;
  /** Position relative to launch x = 0 and ground y = 0, in metres (m). */
  readonly position: Vector2D;
  /** Instantaneous velocity vector in metres per second (m/s). */
  readonly velocity: Vector2D;
  /** Constant acceleration vector in metres per second squared (m/s²). */
  readonly acceleration: Vector2D;
  /** Magnitude of the velocity vector in metres per second (m/s). */
  readonly speed: number;
  /**
   * Direction of velocity in degrees measured counter-clockwise from +x.
   * Explicitly `null` when speed is zero (direction is undefined).
   */
  readonly directionDegrees: number | null;
  /** Mechanical energy components at this instant (J). */
  readonly energy: ProjectileEnergy;
}

/**
 * Analytical summary metrics for a complete projectile flight.
 */
export interface ProjectileSummary {
  /** Initial horizontal velocity component (m/s). */
  readonly initialVelocityX: number;
  /** Initial vertical velocity component (m/s). */
  readonly initialVelocityY: number;
  /** Total elapsed time from launch until ground impact at y = 0 (s). */
  readonly timeOfFlight: number;
  /** Time from launch to peak vertical height (s). */
  readonly timeToApex: number;
  /** Peak vertical elevation above y = 0 during flight (m). */
  readonly maximumHeight: number;
  /** Horizontal distance from x = 0 to the impact point at y = 0 (m). */
  readonly horizontalRange: number;
  /** Coordinates of the highest point of the trajectory (m). */
  readonly apex: Vector2D;
  /** Instantaneous pre-collision velocity vector at ground impact (m/s). */
  readonly impactVelocity: Vector2D;
  /** Speed magnitude immediately prior to ground impact (m/s). */
  readonly impactSpeed: number;
  /**
   * Pre-collision velocity angle in degrees from +x.
   * Explicitly `null` when impact speed is zero.
   */
  readonly impactAngleDegrees: number | null;
  /** Initial total mechanical energy at t = 0 (J). */
  readonly initialMechanicalEnergy: number;
}

export type GravityPresetId = "earth" | "moon" | "mars" | "jupiter";

export interface GravityPreset {
  readonly id: GravityPresetId;
  readonly name: string;
  /** Approximate reference surface gravitational acceleration magnitude (m/s²). */
  readonly gravity: number;
}

export interface ValidationError {
  readonly field: string;
  readonly message: string;
}

export type ValidationResult<T> =
  | { readonly success: true; readonly data: T }
  | { readonly success: false; readonly errors: readonly ValidationError[] };
