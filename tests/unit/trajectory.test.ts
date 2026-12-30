import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  calculateProjectileSummary,
  sampleProjectileTrajectory,
  type ProjectileParameters,
} from "@/lib/physics";

describe("Test Group N — Trajectory sampling", () => {
  it("returns exact sample count with launch and impact endpoints", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const samples = sampleProjectileTrajectory(DEFAULT_PROJECTILE_PARAMETERS, 50);

    expect(samples).toHaveLength(50);
    expect(samples[0].time).toBe(0);
    expect(samples[0].position).toEqual({ x: 0, y: 0 });
    expect(samples[49].time).toBeCloseTo(summary.timeOfFlight, 10);
    expect(samples[49].position.x).toBeCloseTo(summary.horizontalRange, 10);
    expect(samples[49].position.y).toBe(0);
  });

  it("samples monotonically increasing times, non-decreasing x, and non-negative y", () => {
    const params: ProjectileParameters = {
      initialVelocity: 25,
      launchAngle: 55,
      initialHeight: 12,
      gravity: 9.81,
      mass: 2,
    };

    const samples = sampleProjectileTrajectory(params, 120);
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].time).toBeGreaterThan(samples[i - 1].time);
      expect(samples[i].position.x).toBeGreaterThanOrEqual(samples[i - 1].position.x);
      expect(samples[i].position.y).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(samples[i].speed)).toBe(true);
    }
  });

  it("returns a single initial state for zero-duration flights", () => {
    const params: ProjectileParameters = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };

    const samples = sampleProjectileTrajectory(params, 80);
    expect(samples).toHaveLength(1);
    expect(samples[0].time).toBe(0);
    expect(samples[0].position).toEqual({ x: 0, y: 0 });
  });

  it("supports deterministic partial trail sampling via maxTime", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const halfTime = summary.timeOfFlight / 2;
    const partial = sampleProjectileTrajectory(DEFAULT_PROJECTILE_PARAMETERS, 25, {
      maxTime: halfTime,
    });

    expect(partial).toHaveLength(25);
    expect(partial[partial.length - 1].time).toBeCloseTo(halfTime, 10);
    expect(partial[partial.length - 1].position.y).toBeCloseTo(summary.maximumHeight, 8);
  });

  it("is deterministic and does not mutate input parameters", () => {
    const params: ProjectileParameters = { ...DEFAULT_PROJECTILE_PARAMETERS };
    const snapshot = { ...params };

    const first = sampleProjectileTrajectory(params, 32);
    const second = sampleProjectileTrajectory(params, 32);

    expect(params).toEqual(snapshot);
    expect(first).toEqual(second);
  });
});
