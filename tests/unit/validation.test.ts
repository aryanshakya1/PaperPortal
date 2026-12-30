import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  calculateProjectileState,
  calculateProjectileSummary,
  sampleProjectileTrajectory,
  validateProjectileParameters,
  validateSampleCount,
} from "@/lib/physics";

describe("Test Group M — Input validation", () => {
  it("accepts valid default parameters", () => {
    const result = validateProjectileParameters(DEFAULT_PROJECTILE_PARAMETERS);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(DEFAULT_PROJECTILE_PARAMETERS);
    }
  });

  it("rejects non-object and null inputs", () => {
    expect(validateProjectileParameters(null).success).toBe(false);
    expect(validateProjectileParameters(undefined).success).toBe(false);
    expect(validateProjectileParameters([]).success).toBe(false);
    expect(validateProjectileParameters("20").success).toBe(false);
  });

  it("rejects NaN, Infinity, -Infinity, and invalid runtime types", () => {
    const invalidValues: unknown[] = [NaN, Infinity, -Infinity, "20", null, true];

    for (const bad of invalidValues) {
      const res = validateProjectileParameters({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        initialVelocity: bad,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.some((e) => e.field === "initialVelocity")).toBe(true);
      }
    }
  });

  it("rejects out-of-bounds parameter values with field-specific errors", () => {
    const invalidCases = [
      { field: "initialVelocity", value: -1 },
      { field: "initialVelocity", value: 201 },
      { field: "launchAngle", value: -0.1 },
      { field: "launchAngle", value: 90.1 },
      { field: "initialHeight", value: -5 },
      { field: "initialHeight", value: 1001 },
      { field: "gravity", value: 0 },
      { field: "gravity", value: -9.81 },
      { field: "gravity", value: 0.05 },
      { field: "gravity", value: 101 },
      { field: "mass", value: 0 },
      { field: "mass", value: -2 },
      { field: "mass", value: 0.001 },
      { field: "mass", value: 1001 },
    ];

    for (const testCase of invalidCases) {
      const res = validateProjectileParameters({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        [testCase.field]: testCase.value,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.some((e) => e.field === testCase.field)).toBe(true);
      }
    }
  });

  it("rejects missing required fields", () => {
    const partial = { initialVelocity: 20, launchAngle: 45 };
    const res = validateProjectileParameters(partial);
    expect(res.success).toBe(false);
    if (!res.success) {
      const fields = res.errors.map((e) => e.field);
      expect(fields).toContain("initialHeight");
      expect(fields).toContain("gravity");
      expect(fields).toContain("mass");
    }
  });

  it("throws RangeError from calculation APIs on invalid parameters", () => {
    expect(() =>
      calculateProjectileSummary({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        gravity: 0,
      })
    ).toThrow(RangeError);
  });

  it("rejects non-finite observation times", () => {
    expect(() => calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, NaN)).toThrow(RangeError);
    expect(() => calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, Infinity)).toThrow(
      RangeError
    );
    expect(() => calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, -Infinity)).toThrow(
      RangeError
    );
  });

  it("validates sample counts and rejects invalid counts", () => {
    expect(validateSampleCount(120).success).toBe(true);
    expect(validateSampleCount(1).success).toBe(false);
    expect(validateSampleCount(0).success).toBe(false);
    expect(validateSampleCount(-10).success).toBe(false);
    expect(validateSampleCount(10.5).success).toBe(false);
    expect(validateSampleCount(NaN).success).toBe(false);
    expect(validateSampleCount(5000).success).toBe(false);

    expect(() => sampleProjectileTrajectory(DEFAULT_PROJECTILE_PARAMETERS, 1)).toThrow(
      RangeError
    );
    expect(() => sampleProjectileTrajectory(DEFAULT_PROJECTILE_PARAMETERS, 10.5)).toThrow(
      RangeError
    );
  });
});
