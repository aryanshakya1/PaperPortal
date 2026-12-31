import { radiansToDegrees } from "@/lib/physics";
import {
  calculatePendulumEnergy,
  type PendulumTrajectory,
} from "@/lib/physics/pendulum";

export interface PendulumGraphPoint {
  readonly time: number;
  readonly angleDeg: number;
  readonly angularVelocity: number;
  readonly speed: number;
  readonly kineticEnergy: number;
  readonly potentialEnergy: number;
  readonly totalEnergy: number;
}

/**
 * Transforms the deterministic RK4 pendulum trajectory into bounded Recharts data.
 * Never uses an independent cosine approximation.
 */
export function buildPendulumGraphData(
  trajectory: PendulumTrajectory,
  maxPoints = 240
): PendulumGraphPoint[] {
  const { samples, parameters } = trajectory;
  if (samples.length === 0) return [];

  const stride = Math.max(1, Math.ceil(samples.length / maxPoints));
  const points: PendulumGraphPoint[] = [];

  for (let i = 0; i < samples.length; i++) {
    const isLast = i === samples.length - 1;
    if (i !== 0 && !isLast && i % stride !== 0) continue;
    const s = samples[i];
    const e = calculatePendulumEnergy(parameters, s.angleRad, s.angularVelocity);
    points.push({
      time: s.time,
      angleDeg: radiansToDegrees(s.angleRad),
      angularVelocity: s.angularVelocity,
      speed: parameters.length * Math.abs(s.angularVelocity),
      kineticEnergy: e.kinetic,
      potentialEnergy: e.potential,
      totalEnergy: e.total,
    });
  }

  return points;
}
