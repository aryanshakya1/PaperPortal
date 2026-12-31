import { describe, expect, it } from "vitest";
import { normalizeMeasurementUnit } from "@/lib/recognition/units";

describe("Group B — Deterministic SI unit normalization", () => {
  it("converts velocity units accurately", () => {
    const kmh72 = normalizeMeasurementUnit("initialVelocity", 72, "km/h");
    expect(kmh72.success).toBe(true);
    if (kmh72.success) {
      expect(kmh72.normalizedValue).toBeCloseTo(20, 10);
      expect(kmh72.converted).toBe(true);
    }

    const kmh36 = normalizeMeasurementUnit("initialVelocity", 36, "kmph");
    expect(kmh36.success).toBe(true);
    if (kmh36.success) expect(kmh36.normalizedValue).toBeCloseTo(10, 10);

    const cms = normalizeMeasurementUnit("initialVelocity", 500, "cm/s");
    expect(cms.success).toBe(true);
    if (cms.success) expect(cms.normalizedValue).toBeCloseTo(5, 10);

    const zero = normalizeMeasurementUnit("initialVelocity", 0, "m/s");
    expect(zero.success).toBe(true);
    if (zero.success) {
      expect(zero.normalizedValue).toBe(0);
      expect(zero.converted).toBe(false);
    }
  });

  it("converts height/distance, angle, mass, and gravity units accurately", () => {
    const cm = normalizeMeasurementUnit("initialHeight", 500, "cm");
    expect(cm.success && cm.normalizedValue).toBe(5);

    const mm = normalizeMeasurementUnit("initialHeight", 1000, "mm");
    expect(mm.success && mm.normalizedValue).toBe(1);

    const km = normalizeMeasurementUnit("initialHeight", 0.5, "km");
    expect(km.success && km.normalizedValue).toBe(500);

    const gMass = normalizeMeasurementUnit("mass", 250, "g");
    expect(gMass.success && gMass.normalizedValue).toBeCloseTo(0.25, 10);

    const gAcc = normalizeMeasurementUnit("gravity", 980, "cm/s²");
    expect(gAcc.success && gAcc.normalizedValue).toBeCloseTo(9.8, 10);

    const rad = normalizeMeasurementUnit("launchAngle", Math.PI / 2, "rad");
    expect(rad.success).toBe(true);
    if (rad.success) expect(rad.normalizedValue).toBeCloseTo(90, 10);
  });

  it("rejects dimensionally incompatible and unsupported units", () => {
    expect(normalizeMeasurementUnit("initialVelocity", 10, "kg").success).toBe(false);
    expect(normalizeMeasurementUnit("gravity", 9.81, "m/s").success).toBe(false);
    expect(normalizeMeasurementUnit("mass", 5, "m/s").success).toBe(false);
    expect(normalizeMeasurementUnit("initialVelocity", 10, "furlongs/fortnight").success).toBe(false);
    expect(normalizeMeasurementUnit("initialVelocity", 10, null).success).toBe(false);
  });
});
