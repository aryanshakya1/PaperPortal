import {
  calculateProjectileState,
  calculateProjectileSummary,
  sampleProjectileTrajectory,
  type ProjectileParameters,
  type ProjectileState,
} from "@/lib/physics";

export interface ScientificGraphPoint {
  readonly time: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly speed: number;
  readonly kineticEnergy: number;
  readonly potentialEnergy: number;
  readonly totalEnergy: number;
}

function toGraphPoint(state: ProjectileState): ScientificGraphPoint {
  return {
    time: state.time,
    x: state.position.x,
    y: state.position.y,
    vx: state.velocity.x,
    vy: state.velocity.y,
    speed: state.speed,
    kineticEnergy: state.energy.kinetic,
    potentialEnergy: state.energy.potential,
    totalEnergy: state.energy.total,
  };
}

/**
 * Generates a chronologically ordered, duplicate-free graph dataset directly
 * from the authoritative projectile physics engine, inserting the exact apex sample.
 */
export function buildScientificGraphData(
  parameters: ProjectileParameters,
  sampleCount = 120
): ScientificGraphPoint[] {
  const summary = calculateProjectileSummary(parameters);
  const clampedCount = Math.min(Math.max(Math.floor(sampleCount), 2), 240);
  const states = sampleProjectileTrajectory(parameters, clampedCount);
  const points = states.map(toGraphPoint);

  // Insert exact apex state when strictly inside (0, timeOfFlight) without duplicating timestamps.
  if (
    summary.timeToApex > 1e-6 &&
    summary.timeToApex < summary.timeOfFlight - 1e-6
  ) {
    const alreadyExists = points.some(
      (p) => Math.abs(p.time - summary.timeToApex) < 1e-6
    );
    if (!alreadyExists) {
      const apexPoint = toGraphPoint(
        calculateProjectileState(parameters, summary.timeToApex)
      );
      const insertIdx = points.findIndex((p) => p.time > summary.timeToApex);
      if (insertIdx === -1) {
        points.push(apexPoint);
      } else {
        points.splice(insertIdx, 0, apexPoint);
      }
    }
  }

  return points;
}
