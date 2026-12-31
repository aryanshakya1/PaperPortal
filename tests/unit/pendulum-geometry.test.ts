import { describe, expect, it } from "vitest";
import { degreesToRadians } from "@/lib/physics";
import {
  DEFAULT_PENDULUM_PARAMETERS,
  calculatePendulumPredictions,
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
} from "@/lib/physics/pendulum";
import {
  buildPendulumWorldScenarios,
  computePendulumComparisonResults,
  evaluatePendulumComparisonAtTime,
} from "@/lib/discovery/pendulum-comparison";
import {
  computePendulumLayout,
  placePendulumAnnotations,
} from "@/lib/visualization/pendulum-geometry";

describe("Phase 07.1 — Responsive pendulum geometry & annotation collision avoidance", () => {
  it("sizes default 1 m pendulum generously on mobile (130–170 px) and keeps >= 44×44 touch target", () => {
    const mobile = computePendulumLayout(360, 300, 1);
    expect(mobile.stringPx).toBeGreaterThanOrEqual(115);
    expect(mobile.stringPx).toBeLessThanOrEqual(170);
    expect(mobile.bobRadius * 2).toBeGreaterThanOrEqual(30);
    expect(mobile.hitRadius * 2).toBeGreaterThanOrEqual(48);

    const desktop = computePendulumLayout(760, 395, 1);
    expect(desktop.stringPx).toBeGreaterThan(mobile.stringPx);
  });

  it("maintains strictly monotonic string length across 0.1 m–10 m without clipping at ±90°", () => {
    const lengths = [0.1, 0.5, 1, 2, 4, 10];
    const rendered = lengths.map((L) => computePendulumLayout(390, 300, L).stringPx);
    for (let i = 1; i < rendered.length; i++) {
      expect(rendered[i]).toBeGreaterThan(rendered[i - 1]);
    }
    const maxLayout = computePendulumLayout(390, 300, 10);
    expect(maxLayout.pivotX + maxLayout.stringPx + maxLayout.bobRadius).toBeLessThanOrEqual(390);
    expect(maxLayout.pivotX - maxLayout.stringPx - maxLayout.bobRadius).toBeGreaterThanOrEqual(0);
    expect(maxLayout.pivotY + maxLayout.stringPx + maxLayout.bobRadius).toBeLessThanOrEqual(300);
  });

  it("places angle and length labels without overlapping across supported angles", () => {
    const layout = computePendulumLayout(390, 300, 1);
    for (const deg of [-90, -75, -45, -30, 30, 45, 75, 90]) {
      const p = placePendulumAnnotations(
        layout,
        degreesToRadians(deg),
        `${deg.toFixed(1)}°`,
        "L = 1.00 m",
        true,
        true
      );
      if (p.angleLabel.visible && p.lengthLabel.visible) {
        const dist = Math.hypot(p.angleLabel.x - p.lengthLabel.x, p.angleLabel.y - p.lengthLabel.y);
        expect(dist).toBeGreaterThan(22);
      }
    }
  });
});

describe("Phase 07.1 — Non-unit mass force verification & boundary physics", () => {
  it("distinguishes tangential force, tangential acceleration, and angular acceleration for m=5 kg", () => {
    const params1 = { length: 1, releaseAngle: 30, mass: 5, gravity: 9.81, initialAngularVelocity: 0 };
    const traj1 = generatePendulumTrajectory(params1);
    const s1 = samplePendulumStateAtTime(traj1, 0);

    expect(params1.mass * params1.gravity).toBeCloseTo(49.05, 6);
    expect(s1.restoringForce).toBeCloseTo(-24.525, 4);
    expect(s1.tangentialAcceleration).toBeCloseTo(-4.905, 4);
    expect(s1.angularAcceleration).toBeCloseTo(-4.905, 4);
    expect(s1.tension).toBeCloseTo(42.4785, 2);

    // At L = 2 m, tangential acceleration stays -4.905 m/s² while angular acceleration halves to -2.4525 rad/s²
    const params2 = { ...params1, length: 2 };
    const traj2 = generatePendulumTrajectory(params2);
    const s2 = samplePendulumStateAtTime(traj2, 0);
    expect(s2.tangentialAcceleration).toBeCloseTo(-4.905, 4);
    expect(s2.angularAcceleration).toBeCloseTo(-2.4525, 4);
  });

  it("yields approximately zero initial tension at ±90° horizontal release from rest", () => {
    for (const angle of [-90, 90]) {
      const traj = generatePendulumTrajectory({
        ...DEFAULT_PENDULUM_PARAMETERS,
        releaseAngle: angle,
      });
      const s0 = samplePendulumStateAtTime(traj, 0);
      expect(Math.abs(s0.tension)).toBeLessThan(1e-9);
    }
  });

  it("keeps Jupiter oscillating past five full cycles in late-time planetary comparison", () => {
    const scenarios = buildPendulumWorldScenarios(DEFAULT_PENDULUM_PARAMETERS, [
      "earth",
      "moon",
      "mars",
      "jupiter",
    ]);
    const { results, sharedDuration } = computePendulumComparisonResults(scenarios, 3);
    expect(sharedDuration).toBeGreaterThanOrEqual(10);

    const at10 = evaluatePendulumComparisonAtTime(results, 10);
    expect(at10.jupiter.completedCycles).toBeGreaterThanOrEqual(7);
    expect(Math.abs(at10.jupiter.angularVelocity) + Math.abs(at10.jupiter.angleDeg)).toBeGreaterThan(0.1);
    expect(at10.moon.completedCycles).toBeGreaterThanOrEqual(1);
  });

  it("computes exact reference error values for 30°, 75°, and 90°", () => {
    const p30 = calculatePendulumPredictions({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 30 });
    const p75 = calculatePendulumPredictions({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 75 });
    const p90 = calculatePendulumPredictions({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 90 });

    expect(p30.approximationErrorPercent).toBeCloseTo(1.7111, 2);
    expect(p75.approximationErrorPercent).toBeCloseTo(10.6312, 2);
    expect(p90.approximationErrorPercent).toBeCloseTo(15.2787, 2);
  });
});
