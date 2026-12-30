import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  calculateProjectileSummary,
  type ProjectileParameters,
} from "@/lib/physics";
import {
  calculateProjectileViewport,
  computeNiceTicks,
  formatTickValue,
  screenToWorld,
  worldToScreen,
} from "@/lib/visualization/coordinates";

const DEFAULT_OPTIONS = {
  width: 560,
  height: 290,
  padding: { top: 28, right: 24, bottom: 38, left: 46 },
};

describe("Test Group O — Coordinate transformations", () => {
  it("maps origin, positive x right, positive y up, and round-trips accurately", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const viewport = calculateProjectileViewport(
      DEFAULT_PROJECTILE_PARAMETERS,
      summary,
      DEFAULT_OPTIONS
    );

    const origin = worldToScreen({ x: 0, y: 0 }, viewport);
    const right = worldToScreen({ x: 10, y: 0 }, viewport);
    const up = worldToScreen({ x: 0, y: 10 }, viewport);

    expect(origin.x).toBe(viewport.originScreenX);
    expect(origin.y).toBe(viewport.originScreenY);
    expect(right.x).toBeGreaterThan(origin.x);
    expect(up.y).toBeLessThan(origin.y);

    // True-scale: equal physical displacement gives equal pixel displacement (45° vector)
    const dxPx = right.x - origin.x;
    const dyPx = origin.y - up.y;
    expect(dxPx).toBeCloseTo(dyPx, 10);

    // Round-trip inverse check
    const sampleWorld = { x: 20.387, y: 10.193 };
    const roundTripped = screenToWorld(worldToScreen(sampleWorld, viewport), viewport);
    expect(roundTripped.x).toBeCloseTo(sampleWorld.x, 10);
    expect(roundTripped.y).toBeCloseTo(sampleWorld.y, 10);
  });

  it("fits low-velocity trajectories cleanly without bloated axis floors", () => {
    const lowV: ProjectileParameters = {
      initialVelocity: 5,
      launchAngle: 30,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };
    const summary = calculateProjectileSummary(lowV);
    const viewport = calculateProjectileViewport(lowV, summary, DEFAULT_OPTIONS);

    // Horizontal span should closely match ~2.21 m * 1.12 ≈ 2.48 m (nowhere near 10 m)
    expect(viewport.worldMaxX).toBeLessThan(4);
    expect(viewport.worldMaxX).toBeGreaterThan(summary.horizontalRange);
    expect(viewport.worldMaxY).toBeGreaterThan(summary.maximumHeight);
  });

  it("handles vertical launches, elevated launches, and zero-duration flights safely", () => {
    const vertical: ProjectileParameters = {
      initialVelocity: 20,
      launchAngle: 90,
      initialHeight: 0,
      gravity: 10,
      mass: 1,
    };
    const vViewport = calculateProjectileViewport(
      vertical,
      calculateProjectileSummary(vertical),
      DEFAULT_OPTIONS
    );
    expect(Number.isFinite(vViewport.pixelsPerMetre)).toBe(true);
    expect(vViewport.pixelsPerMetre).toBeGreaterThan(0);

    const elevated: ProjectileParameters = {
      initialVelocity: 10,
      launchAngle: 0,
      initialHeight: 20,
      gravity: 10,
      mass: 1,
    };
    const eSummary = calculateProjectileSummary(elevated);
    const eViewport = calculateProjectileViewport(elevated, eSummary, DEFAULT_OPTIONS);
    const launchScreen = worldToScreen({ x: 0, y: 20 }, eViewport);
    expect(launchScreen.y).toBeGreaterThanOrEqual(DEFAULT_OPTIONS.padding.top - 1e-6);

    const stationary: ProjectileParameters = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };
    const sViewport = calculateProjectileViewport(
      stationary,
      calculateProjectileSummary(stationary),
      DEFAULT_OPTIONS
    );
    expect(Number.isFinite(sViewport.pixelsPerMetre)).toBe(true);
    expect(sViewport.pixelsPerMetre).toBeGreaterThan(0);
  });

  it("rejects invalid viewport dimensions", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    expect(() =>
      calculateProjectileViewport(DEFAULT_PROJECTILE_PARAMETERS, summary, {
        ...DEFAULT_OPTIONS,
        width: 0,
      })
    ).toThrow(RangeError);
    expect(() =>
      calculateProjectileViewport(DEFAULT_PROJECTILE_PARAMETERS, summary, {
        ...DEFAULT_OPTIONS,
        height: -100,
      })
    ).toThrow(RangeError);
    expect(() =>
      calculateProjectileViewport(DEFAULT_PROJECTILE_PARAMETERS, summary, {
        ...DEFAULT_OPTIONS,
        padding: { top: 200, right: 0, bottom: 200, left: 0 },
      })
    ).toThrow(RangeError);
  });

  it("generates readable nice ticks for both small and large ranges", () => {
    const small = computeNiceTicks(1.2, 5);
    expect(small.step).toBeLessThanOrEqual(0.5);
    expect(small.ticks[0]).toBe(0);
    expect(formatTickValue(0.25, 0.25)).toBe("0.25");
    expect(formatTickValue(0.5, small.step)).toBe("0.5");

    const large = computeNiceTicks(247, 5);
    expect(large.ticks[0]).toBe(0);
    expect(large.ticks[large.ticks.length - 1]).toBeLessThanOrEqual(247 + large.step * 1e-6);
    expect(formatTickValue(100, large.step)).toBe("100");
  });
});
