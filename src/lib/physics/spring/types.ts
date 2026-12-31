import type { ValidationError, ValidationResult } from "../types";

export type DampingRegime = "undamped" | "underdamped" | "critical" | "overdamped";

/**
 * Parameters for a horizontal 1D ideal linear spring-mass-damper oscillator.
 *
 * m x'' + c x' + k x = 0
 *
 * Units:
 * - mass: kg
 * - springConstant: N/m
 * - initialDisplacement: m (positive = right / extended, negative = left / compressed)
 * - initialVelocity: m/s
 * - dampingCoefficient: N·s/m (>= 0)
 */
export interface SpringParameters {
  readonly mass: number;
  readonly springConstant: number;
  readonly initialDisplacement: number;
  readonly initialVelocity: number;
  readonly dampingCoefficient: number;
}

export interface SpringEnergy {
  /** Kinetic energy: 0.5 * m * v² (J). */
  readonly kinetic: number;
  /** Elastic potential energy: 0.5 * k * x² (J). */
  readonly potential: number;
  /** Remaining mechanical energy: KE + PE (J). */
  readonly mechanical: number;
  /** Cumulative dissipated thermal energy: E₀ - E_mech (J). */
  readonly dissipated: number;
  /** Initial total energy E₀ (J). */
  readonly initial: number;
  /** Instantaneous dissipated power: c * v² (W). */
  readonly dissipatedPower: number;
}

export interface SpringState {
  /** Elapsed physical time (s). */
  readonly time: number;
  /** Signed displacement from equilibrium (m). */
  readonly displacement: number;
  /** Signed velocity dx/dt (m/s). */
  readonly velocity: number;
  /** Signed acceleration d²x/dt² = (-kx - cv)/m (m/s²). */
  readonly acceleration: number;
  /** Instantaneous speed |v| (m/s). */
  readonly speed: number;
  /** Spring restoring force F_s = -k x (N). */
  readonly springForce: number;
  /** Viscous damping force F_d = -c v (N). */
  readonly dampingForce: number;
  /** Net horizontal force F_net = F_s + F_d (N). */
  readonly netForce: number;
  /** Energy accounting snapshot (J, W). */
  readonly energy: SpringEnergy;
  /** Completed oscillation cycles for oscillatory regimes (0 for critical/overdamped/stationary). */
  readonly completedCycles: number;
  /** Underdamped/undamped upper envelope bound ±E(t) when applicable, null otherwise. */
  readonly envelope: number | null;
}

export interface SpringPredictions {
  readonly isStationary: boolean;
  readonly regime: DampingRegime;
  readonly regimeLabel: string;
  /** Natural angular frequency ω₀ = √(k/m) (rad/s). */
  readonly naturalOmega: number;
  /** Natural frequency f₀ = ω₀/(2π) (Hz). */
  readonly naturalFrequency: number;
  /** Natural period T₀ = 2π/ω₀ (s). */
  readonly naturalPeriod: number;
  /** Critical damping coefficient c_c = 2√(mk) (N·s/m). */
  readonly criticalDamping: number;
  /** Decay coefficient β = c/(2m) (s⁻¹). */
  readonly decayBeta: number;
  /** Damping ratio ζ = c/c_c. */
  readonly dampingRatio: number;
  /** Damped angular frequency ω_d = ω₀√(1 - ζ²) for underdamped, null otherwise. */
  readonly dampedOmega: number | null;
  /** Damped period T_d = 2π/ω_d for oscillatory regimes, null for critical/overdamped. */
  readonly dampedPeriod: number | null;
  /** Damped frequency f_d = ω_d/(2π) for oscillatory regimes, null otherwise. */
  readonly dampedFrequency: number | null;
  /** Undamped energy-based displacement bound X_bound = √(x₀² + (m/k)v₀²) (m). */
  readonly displacementBound: number;
  /** Max possible speed for undamped equivalent √(2E₀/m) (m/s). */
  readonly maxUndampedSpeed: number;
  /** Max acceleration magnitude at undamped amplitude (m/s²). */
  readonly maxUndampedAcceleration: number;
  /** Initial mechanical energy E₀ (J). */
  readonly initialEnergy: number;
  /** Recommended finite observation duration (s). */
  readonly observationWindow: number;
  /** Characteristic decay time constant 1/β (s) when c > 0, null when undamped. */
  readonly decayTimeConstant: number | null;
}

export interface SpringSample {
  readonly time: number;
  readonly displacement: number;
  readonly velocity: number;
  readonly acceleration: number;
  readonly springForce: number;
  readonly dampingForce: number;
  readonly netForce: number;
  readonly kineticEnergy: number;
  readonly potentialEnergy: number;
  readonly mechanicalEnergy: number;
  readonly dissipatedEnergy: number;
  readonly envelope: number | null;
}

export type SpringValidationResult = ValidationResult<SpringParameters>;
export type SpringValidationError = ValidationError;
