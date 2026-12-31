import type { ValidationError, ValidationResult } from "../types";

/**
 * Input parameters for an ideal simple pendulum released from rest
 * (or with an optional initial angular velocity, defaulted to 0 rad/s).
 *
 * Units:
 * - length: metres (m)
 * - releaseAngle: degrees (°), positive right of downward vertical
 * - mass: kilograms (kg)
 * - gravity: m/s² (positive magnitude)
 * - initialAngularVelocity: rad/s (optional, defaults to 0)
 */
export interface PendulumParameters {
  readonly length: number;
  readonly releaseAngle: number;
  readonly mass: number;
  readonly gravity: number;
  readonly initialAngularVelocity?: number;
}

export interface PendulumEnergy {
  /** Kinetic energy: 0.5 * m * L^2 * ω^2 (J). */
  readonly kinetic: number;
  /** Gravitational potential energy relative to lowest point: m * g * L * (1 - cos(θ)) (J). */
  readonly potential: number;
  /** Total mechanical energy: KE + PE (J). */
  readonly total: number;
}

export interface PendulumState {
  /** Elapsed physical time (s). */
  readonly time: number;
  /** Angular displacement from downward vertical (rad). Positive = right. */
  readonly angleRad: number;
  /** Angular displacement from downward vertical (deg). Positive = right. */
  readonly angleDeg: number;
  /** Angular velocity dθ/dt (rad/s). */
  readonly angularVelocity: number;
  /** Angular acceleration d²θ/dt² = -(g/L) sin(θ) (rad/s²). */
  readonly angularAcceleration: number;
  /** Signed tangential velocity L * ω (m/s). */
  readonly tangentialVelocity: number;
  /** Instantaneous speed L * |ω| (m/s, always >= 0). */
  readonly speed: number;
  /** Signed tangential acceleration -g * sin(θ) (m/s²). */
  readonly tangentialAcceleration: number;
  /** Centripetal/radial acceleration magnitude L * ω^2 (m/s²). */
  readonly radialAcceleration: number;
  /** String tension m * (g * cos(θ) + L * ω^2) (N). */
  readonly tension: number;
  /** Tangential restoring force component -m * g * sin(θ) (N). */
  readonly restoringForce: number;
  /** Height above the lowest equilibrium point: L * (1 - cos(θ)) (m). */
  readonly heightAboveLowest: number;
  /** Mechanical energy components (J). */
  readonly energy: PendulumEnergy;
  /** Small-angle approximation angle at time t (rad). */
  readonly smallAngleRad: number;
  /** Small-angle approximation angle at time t (deg). */
  readonly smallAngleDeg: number;
  /** Number of completed full oscillations (floor(t / T_nonlin), 0 when stationary). */
  readonly completedCycles: number;
}

export interface PendulumSample {
  readonly time: number;
  readonly angleRad: number;
  readonly angularVelocity: number;
}

export interface PendulumPredictions {
  /** True when |θ₀| ≈ 0 and ω₀ ≈ 0 (pendulum remains at rest). */
  readonly isStationary: boolean;
  /** Exact nonlinear period via complete elliptic integral K(k) (s). For stationary, equals small-angle limiting period. */
  readonly nonlinearPeriod: number;
  /** Small-angle limiting period 2π√(L/g) (s). */
  readonly smallAnglePeriod: number;
  /** Nonlinear frequency 1 / T_nonlin (Hz). */
  readonly frequency: number;
  /** Small-angle frequency 1 / T_small (Hz). */
  readonly smallAngleFrequency: number;
  /** Relative error |T_nonlin - T_small| / T_nonlin * 100 (%). */
  readonly approximationErrorPercent: number;
  /** Maximum height above equilibrium: L * (1 - cos(θ₀)) (m). */
  readonly maxHeight: number;
  /** Maximum tangential speed at lowest point (m/s). */
  readonly maxSpeed: number;
  /** Initial total mechanical energy E₀ (J). */
  readonly initialEnergy: number;
  /** Initial angular acceleration at release (rad/s²). */
  readonly initialAngularAcceleration: number;
  /** Initial string tension at release (N). */
  readonly initialTension: number;
  /** Maximum string tension at equilibrium (N). */
  readonly maxTension: number;
  /** Default observation window (5 complete nonlinear cycles for nonzero amplitude, 0 for stationary). */
  readonly observationWindow: number;
  /** First equilibrium crossing time (T_nonlin / 4 for release from rest, 0 for stationary). */
  readonly firstLowestPointTime: number;
}

export interface PendulumTrajectory {
  readonly parameters: PendulumParameters;
  readonly predictions: PendulumPredictions;
  readonly duration: number;
  readonly timeStep: number;
  readonly sampleInterval: number;
  readonly samples: readonly PendulumSample[];
  /** Maximum absolute relative energy drift across all samples (|E - E₀| / E₀ * 100 %). */
  readonly maxRelativeEnergyDriftPercent: number;
}

export type PendulumValidationResult = ValidationResult<PendulumParameters>;
export type PendulumValidationError = ValidationError;
