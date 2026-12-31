import { calculateSpringPredictions } from "./physics";
import { evaluateSpringState } from "./solution";
import type { SpringParameters, SpringSample } from "./types";

/**
 * Generates bounded deterministic samples across the observation window
 * using the exact analytical spring-mass solution.
 */
export function sampleSpringTrajectory(
  parameters: SpringParameters,
  sampleCount = 220,
  customDuration?: number
): SpringSample[] {
  const pred = calculateSpringPredictions(parameters);
  const duration =
    customDuration !== undefined && Number.isFinite(customDuration) && customDuration >= 0
      ? customDuration
      : pred.observationWindow;

  if (pred.isStationary || duration <= 0) {
    const s = evaluateSpringState(parameters, 0, pred);
    return [
      {
        time: 0,
        displacement: s.displacement,
        velocity: s.velocity,
        acceleration: s.acceleration,
        springForce: s.springForce,
        dampingForce: s.dampingForce,
        netForce: s.netForce,
        kineticEnergy: s.energy.kinetic,
        potentialEnergy: s.energy.potential,
        mechanicalEnergy: s.energy.mechanical,
        dissipatedEnergy: s.energy.dissipated,
        envelope: s.envelope,
      },
    ];
  }

  const n = Math.max(40, Math.min(480, Math.round(sampleCount)));
  const points: SpringSample[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i === n ? duration : (duration * i) / n;
    const s = evaluateSpringState(parameters, t, pred);
    points.push({
      time: s.time,
      displacement: s.displacement,
      velocity: s.velocity,
      acceleration: s.acceleration,
      springForce: s.springForce,
      dampingForce: s.dampingForce,
      netForce: s.netForce,
      kineticEnergy: s.energy.kinetic,
      potentialEnergy: s.energy.potential,
      mechanicalEnergy: s.energy.mechanical,
      dissipatedEnergy: s.energy.dissipated,
      envelope: s.envelope,
    });
  }

  return points;
}

/**
 * Finds the next equilibrium crossing (x = 0) time for oscillatory regimes
 * released from rest (`v₀ ≈ 0`). Returns null for critical/overdamped/stationary.
 */
export function getNextSpringEquilibriumTime(
  parameters: SpringParameters,
  currentTime: number,
  duration: number
): number | null {
  const pred = calculateSpringPredictions(parameters);
  if (pred.isStationary || duration <= 0) return null;
  if (pred.regime !== "undamped" && pred.regime !== "underdamped") return null;
  const period = pred.dampedPeriod ?? pred.naturalPeriod;
  if (period <= 0) return null;

  const quarter = period / 4;
  const half = period / 2;
  const eps = 1e-3;
  const k = Math.max(0, Math.ceil((currentTime + eps - quarter) / half));
  const next = quarter + k * half;
  return next <= duration ? next : quarter;
}
