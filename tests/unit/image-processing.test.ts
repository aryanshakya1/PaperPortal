import { describe, expect, it } from "vitest";
import {
  applyRotationToDimensions,
  calculateOutputDimensions,
  clampNormalizedCrop,
  computeContainedRect,
  normalizeRotation,
  normalizedCropToPixels,
  rotateClockwise,
  rotateCounterClockwise,
  screenRectToNormalizedCrop,
} from "@/lib/scanner";

describe("Group B — Output image resizing", () => {
  it("resizes landscape, portrait, and square images to max 1600px without upscaling", () => {
    expect(calculateOutputDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(calculateOutputDimensions(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(calculateOutputDimensions(2000, 2000)).toEqual({ width: 1600, height: 1600 });
    expect(calculateOutputDimensions(1200, 800)).toEqual({ width: 1200, height: 800 });
  });

  it("throws on zero or invalid dimensions", () => {
    expect(() => calculateOutputDimensions(0, 800)).toThrow(RangeError);
    expect(() => calculateOutputDimensions(800, -10)).toThrow(RangeError);
    expect(() => calculateOutputDimensions(NaN, 800)).toThrow(RangeError);
  });
});

describe("Group C — Rotation geometry", () => {
  it("swaps dimensions on 90/270 and preserves on 0/180", () => {
    expect(applyRotationToDimensions({ width: 1400, height: 1000 }, 90)).toEqual({
      width: 1000,
      height: 1400,
    });
    expect(applyRotationToDimensions({ width: 1400, height: 1000 }, 180)).toEqual({
      width: 1400,
      height: 1000,
    });

    // Four consecutive clockwise rotations restore 0°.
    let rot = rotateClockwise(0);
    rot = rotateClockwise(rot);
    rot = rotateClockwise(rot);
    rot = rotateClockwise(rot);
    expect(rot).toBe(0);
    expect(rotateCounterClockwise(0)).toBe(270);
    expect(normalizeRotation(NaN)).toBe(0);
  });
});

describe("Group D — Crop coordinate mapping", () => {
  it("maps full, center, letterboxed, and clamped crops accurately", () => {
    expect(normalizedCropToPixels({ x: 0, y: 0, width: 1, height: 1 }, { width: 1000, height: 800 })).toEqual({
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    });

    expect(
      normalizedCropToPixels({ x: 0.25, y: 0.25, width: 0.5, height: 0.5 }, { width: 1000, height: 800 })
    ).toEqual({
      x: 250,
      y: 200,
      width: 500,
      height: 400,
    });

    // Letterboxed container: 800×400 holding a 1000×1000 square -> centered 400×400 at x=200
    const contained = computeContainedRect(800, 400, 1000, 1000);
    expect(contained).toEqual({ x: 200, y: 0, width: 400, height: 400 });

    const norm = screenRectToNormalizedCrop({ x: 300, y: 100, width: 200, height: 200 }, contained);
    expect(norm.x).toBeCloseTo(0.25, 6);
    expect(norm.y).toBeCloseTo(0.25, 6);
    expect(norm.width).toBeCloseTo(0.5, 6);
    expect(norm.height).toBeCloseTo(0.5, 6);

    // Zero-size / out-of-bounds clamp safety
    const clamped = clampNormalizedCrop({ x: -0.5, y: 0.95, width: 0, height: 0 });
    expect(clamped.x).toBe(0);
    expect(clamped.width).toBeGreaterThanOrEqual(0.08);
    expect(clamped.height).toBeGreaterThanOrEqual(0.08);
    expect(clamped.y + clamped.height).toBeLessThanOrEqual(1);
  });
});
