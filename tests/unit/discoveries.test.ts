import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECTILE_PARAMETERS } from "@/lib/physics";
import { computeComparisonResults } from "@/lib/discovery/comparison";
import { buildDiscoveryScenarios } from "@/lib/discovery/discoveries";

describe("Group F — Guided Physics Discoveries", () => {
  it("verifies complementary angles (30° vs 60°) yield equal range and distinct heights", () => {
    const results = computeComparisonResults(
      buildDiscoveryScenarios("complementary-angles", DEFAULT_PROJECTILE_PARAMETERS),
      60
    );
    expect(results[0].summary.horizontalRange).toBeCloseTo(results[1].summary.horizontalRange, 6);
    expect(results[1].summary.maximumHeight).toBeGreaterThan(results[0].summary.maximumHeight);
  });

  it("verifies mass independence (1 kg vs 10 kg) with 10x energy scaling", () => {
    const results = computeComparisonResults(
      buildDiscoveryScenarios("mass-independence", DEFAULT_PROJECTILE_PARAMETERS),
      40
    );
    expect(results[0].summary.horizontalRange).toBe(results[1].summary.horizontalRange);
    expect(results[1].summary.initialMechanicalEnergy).toBeCloseTo(
      results[0].summary.initialMechanicalEnergy * 10,
      8
    );
  });

  it("verifies 45° maximizes equal-height ideal range across 15°–75°", () => {
    const results = computeComparisonResults(
      buildDiscoveryScenarios("maximum-range", DEFAULT_PROJECTILE_PARAMETERS),
      40
    );
    const max45 = results.find((r) => r.scenario.id === "a45")!;
    for (const r of results) {
      if (r.scenario.id !== "a45") {
        expect(max45.summary.horizontalRange).toBeGreaterThan(r.summary.horizontalRange);
      }
    }
  });

  it("verifies halving gravity doubles range, height, and flight time at full precision", () => {
    const results = computeComparisonResults(
      buildDiscoveryScenarios("half-gravity", DEFAULT_PROJECTILE_PARAMETERS),
      40
    );
    expect(results[1].scenario.parameters.gravity).toBe(DEFAULT_PROJECTILE_PARAMETERS.gravity / 2);
    expect(results[1].summary.horizontalRange).toBeCloseTo(
      results[0].summary.horizontalRange * 2,
      8
    );
    expect(results[1].summary.maximumHeight).toBeCloseTo(
      results[0].summary.maximumHeight * 2,
      8
    );
    expect(results[1].summary.timeOfFlight).toBeCloseTo(
      results[0].summary.timeOfFlight * 2,
      8
    );
  });

  it("does not mutate the user's base parameters when building discovery scenarios", () => {
    const userBase = {
      initialVelocity: 25,
      launchAngle: 42,
      initialHeight: 12,
      gravity: 9.81,
      mass: 2.5,
    };
    const snapshot = { ...userBase };

    for (const id of [
      "complementary-angles",
      "mass-independence",
      "maximum-range",
      "half-gravity",
      "energy-conservation",
    ] as const) {
      buildDiscoveryScenarios(id, userBase);
      expect(userBase).toEqual(snapshot);
    }
  });
});
