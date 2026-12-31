import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECTILE_PARAMETERS, calculateProjectileState } from "@/lib/physics";
import { formatScientific } from "@/lib/lab/projectile-lab";
import {
  buildPlanetaryScenarios,
  calculateSharedViewport,
  computeComparisonResults,
  evaluateComparisonAtTime,
  generateComparisonInsights,
  getLongestFlightTime,
} from "@/lib/discovery/comparison";

describe("Group A — Planetary comparison", () => {
  it("preserves launch parameters and varies only gravity across Earth, Moon, Mars, and Jupiter", () => {
    const scenarios = buildPlanetaryScenarios(DEFAULT_PROJECTILE_PARAMETERS, [
      "earth",
      "moon",
      "mars",
      "jupiter",
    ]);
    expect(scenarios).toHaveLength(4);
    for (const s of scenarios) {
      expect(s.parameters.initialVelocity).toBe(20);
      expect(s.parameters.launchAngle).toBe(45);
      expect(s.parameters.initialHeight).toBe(0);
      expect(s.parameters.mass).toBe(1);
    }

    const results = computeComparisonResults(scenarios, 80);
    const byId = Object.fromEntries(results.map((r) => [r.scenario.id, r]));

    expect(byId.earth.summary.horizontalRange).toBeCloseTo(40.7747, 4);
    expect(byId.moon.summary.horizontalRange).toBeCloseTo(246.9136, 4);
    expect(byId.mars.summary.horizontalRange).toBeCloseTo(107.8167, 4);
    expect(byId.jupiter.summary.horizontalRange).toBeCloseTo(16.1355, 4);

    // Equal-height impact speeds are all equal to initial speed
    for (const r of results) {
      expect(r.summary.impactSpeed).toBeCloseTo(20, 6);
    }

    // Shared equal-scale viewport contains every trajectory
    const vp = calculateSharedViewport(results, 760, 385, {
      top: 32,
      right: 30,
      bottom: 44,
      left: 54,
    });
    expect(vp.worldMaxX).toBeGreaterThan(byId.moon.summary.horizontalRange);
    expect(vp.worldMaxY).toBeGreaterThan(byId.moon.summary.maximumHeight);
  });
});

describe("Group B — Simultaneous planetary playback", () => {
  it("clamps landed worlds while airborne worlds continue moving", () => {
    const scenarios = buildPlanetaryScenarios(DEFAULT_PROJECTILE_PARAMETERS, [
      "earth",
      "moon",
      "mars",
      "jupiter",
    ]);
    const results = computeComparisonResults(scenarios, 60);
    const longest = getLongestFlightTime(results);
    expect(longest).toBeCloseTo(17.4594, 3);

    // At t = 1.5 s, Jupiter (~1.14 s) has landed; Earth/Mars/Moon remain airborne
    const at15 = Object.fromEntries(
      evaluateComparisonAtTime(results, 1.5).map((s) => [s.scenarioId, s])
    );
    expect(at15.jupiter.landed).toBe(true);
    expect(at15.jupiter.state.position.y).toBe(0);
    expect(at15.earth.landed).toBe(false);
    expect(at15.mars.landed).toBe(false);
    expect(at15.moon.landed).toBe(false);

    // Airborne worlds share identical horizontal position at equal time
    expect(at15.earth.state.position.x).toBeCloseTo(at15.moon.state.position.x, 8);
    expect(at15.earth.state.position.x).toBeCloseTo(at15.mars.state.position.x, 8);

    // At t = 3.0 s, Earth (~2.88 s) and Jupiter have landed
    const at3 = Object.fromEntries(
      evaluateComparisonAtTime(results, 3).map((s) => [s.scenarioId, s])
    );
    expect(at3.earth.landed).toBe(true);
    expect(at3.jupiter.landed).toBe(true);
    expect(at3.mars.landed).toBe(false);
    expect(at3.moon.landed).toBe(false);
  });
});

describe("Group C — Comparison insights", () => {
  it("computes deterministic Moon-vs-Earth ratio without NaN or Infinity", () => {
    const results = computeComparisonResults(
      buildPlanetaryScenarios(DEFAULT_PROJECTILE_PARAMETERS, ["earth", "moon", "mars", "jupiter"]),
      40
    );
    const insights = generateComparisonInsights(results);
    expect(insights.length).toBeGreaterThanOrEqual(2);
    expect(insights[0].text).toContain("6.06×");
    for (const i of insights) {
      expect(i.text).not.toContain("NaN");
      expect(i.text).not.toContain("Infinity");
    }
  });

  it("handles vertical free fall without division-by-zero range ratios", () => {
    const freeFallBase = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 45,
      gravity: 9.81,
      mass: 1,
    };
    const results = computeComparisonResults(
      buildPlanetaryScenarios(freeFallBase, ["earth", "moon"]),
      40
    );
    const insights = generateComparisonInsights(results);
    expect(insights[0].text).toContain("0 m");
    expect(insights[0].text).not.toContain("NaN");
    expect(insights[0].text).not.toContain("Infinity");
  });

  it("handles comparison with a single active world safely", () => {
    const results = computeComparisonResults(
      buildPlanetaryScenarios(DEFAULT_PROJECTILE_PARAMETERS, ["mars"]),
      30
    );
    const insights = generateComparisonInsights(results);
    expect(insights).toHaveLength(1);
    expect(insights[0].text).toContain("Mars");
    expect(insights[0].text).not.toContain("NaN");
  });

  it("handles zero-duration ground-level release without invalid ratios or stationary angle", () => {
    const stationaryGround = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };
    const state = calculateProjectileState(stationaryGround, 0);
    expect(state.directionDegrees).toBeNull();
    expect(state.speed).toBe(0);

    const results = computeComparisonResults(
      buildPlanetaryScenarios(stationaryGround, ["earth", "moon"]),
      20
    );
    expect(getLongestFlightTime(results)).toBe(0);
    const insights = generateComparisonInsights(results);
    expect(insights[0].text).toContain("0.00 s");
    expect(insights[0].text).not.toContain("NaN");
    expect(insights[0].text).not.toContain("Infinity");

    const vp = calculateSharedViewport(results, 360, 220, { top: 32, right: 22, bottom: 40, left: 44 });
    expect(Number.isFinite(vp.pixelsPerMetre)).toBe(true);
    expect(vp.pixelsPerMetre).toBeGreaterThan(0);
  });

  it("handles vertical 90° launch comparison with zero horizontal range", () => {
    const vertical = {
      initialVelocity: 20,
      launchAngle: 90,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };
    const results = computeComparisonResults(
      buildPlanetaryScenarios(vertical, ["earth", "mars"]),
      30
    );
    for (const r of results) {
      expect(r.summary.horizontalRange).toBeLessThan(1e-9);
    }
    const insights = generateComparisonInsights(results);
    expect(insights[0].text).toContain("Mars");
    expect(insights[0].text).toContain("0 m");
    expect(insights[0].text).not.toContain("NaN");
  });

  it("handles elevated launch comparison and reports gravity-dependent impact speed", () => {
    const elevated = {
      initialVelocity: 25,
      launchAngle: 30,
      initialHeight: 10,
      gravity: 9.81,
      mass: 1,
    };
    const results = computeComparisonResults(
      buildPlanetaryScenarios(elevated, ["earth", "moon"]),
      30
    );
    const byId = Object.fromEntries(results.map((r) => [r.scenario.id, r]));
    expect(byId.earth.summary.impactSpeed).toBeGreaterThan(byId.moon.summary.impactSpeed);
    const insights = generateComparisonInsights(results);
    expect(insights.some((i) => i.id === "elevated-impact-speed")).toBe(true);
  });

  it("prevents -0.00 formatting while preserving genuine small negative values", () => {
    expect(formatScientific(-0)).toBe("0.00");
    expect(formatScientific(-0.0001)).toBe("0.00");
    expect(formatScientific(-1e-12)).toBe("0.00");
    expect(formatScientific(-0.01)).toBe("-0.01");
    expect(formatScientific(-0.006)).toBe("-0.01");
    expect(formatScientific(Number.NaN)).toBe("—");
  });
});
