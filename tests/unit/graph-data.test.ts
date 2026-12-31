import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECTILE_PARAMETERS, calculateProjectileSummary } from "@/lib/physics";
import { buildScientificGraphData } from "@/lib/discovery/graph-data";

describe("Group D — Synchronized scientific graph data", () => {
  it("includes exact start, exact apex, and landing endpoints with conserved energy", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const points = buildScientificGraphData(DEFAULT_PROJECTILE_PARAMETERS, 120);

    expect(points[0].time).toBe(0);
    expect(points[0].y).toBe(0);
    expect(points[0].kineticEnergy).toBeCloseTo(200, 8);
    expect(points[0].potentialEnergy).toBeCloseTo(0, 8);

    const last = points[points.length - 1];
    expect(last.time).toBeCloseTo(summary.timeOfFlight, 10);
    expect(last.y).toBe(0);
    expect(last.vy).toBeLessThan(0);

    // Monotonic strictly increasing times (no duplicates)
    for (let i = 1; i < points.length; i++) {
      expect(points[i].time).toBeGreaterThan(points[i - 1].time);
      expect(points[i].totalEnergy).toBeCloseTo(200, 8);
      expect(points[i].vx).toBeCloseTo(summary.initialVelocityX, 8);
    }

    // Exact apex sample present
    const apexSample = points.find((p) => Math.abs(p.time - summary.timeToApex) < 1e-8);
    expect(apexSample).toBeDefined();
    expect(apexSample?.y).toBeCloseTo(summary.maximumHeight, 8);
    expect(apexSample?.vy).toBeCloseTo(0, 8);
  });

  it("handles free fall with zero horizontal distance and starting at peak height", () => {
    const freeFall = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 45,
      gravity: 9.81,
      mass: 1,
    };
    const points = buildScientificGraphData(freeFall, 60);
    expect(points[0].y).toBe(45);
    expect(points[0].vx).toBe(0);
    for (const p of points) {
      expect(p.x).toBe(0);
      expect(p.vy).toBeLessThanOrEqual(0);
    }
  });
});
