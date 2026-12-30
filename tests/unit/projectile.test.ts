import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  calculateProjectileState,
  calculateProjectileSummary,
  degreesToRadians,
  radiansToDegrees,
  type ProjectileParameters,
} from "@/lib/physics";

describe("angle conversions", () => {
  it("converts between degrees and radians accurately", () => {
    expect(degreesToRadians(0)).toBe(0);
    expect(degreesToRadians(90)).toBeCloseTo(Math.PI / 2, 12);
    expect(degreesToRadians(45)).toBeCloseTo(Math.PI / 4, 12);
    expect(radiansToDegrees(Math.PI)).toBeCloseTo(180, 12);
  });
});

describe("Test Group A — Standard Earth launch", () => {
  it("matches independently derived analytical values for 20 m/s at 45°", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const initial = calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, 0);

    expect(summary.initialVelocityX).toBeCloseTo(14.1421356237, 8);
    expect(summary.initialVelocityY).toBeCloseTo(14.1421356237, 8);
    expect(summary.horizontalRange).toBeCloseTo(40.7747196738, 8);
    expect(summary.maximumHeight).toBeCloseTo(10.1936799185, 8);
    expect(summary.timeOfFlight).toBeCloseTo(2.8832080782, 8);
    expect(summary.timeToApex).toBeCloseTo(1.4416040391, 8);
    expect(summary.apex.x).toBeCloseTo(20.3873598369, 8);
    expect(summary.apex.y).toBeCloseTo(10.1936799185, 8);

    expect(initial.energy.kinetic).toBeCloseTo(200, 8);
    expect(initial.energy.potential).toBeCloseTo(0, 8);
    expect(initial.energy.total).toBeCloseTo(200, 8);
    expect(summary.initialMechanicalEnergy).toBeCloseTo(200, 8);
    expect(summary.impactSpeed).toBeCloseTo(20, 8);
    expect(summary.impactAngleDegrees).toBeCloseTo(-45, 8);
  });
});

describe("Test Group B — Alternative launch", () => {
  it("matches reference values for 25 m/s at 30° on Earth", () => {
    const params: ProjectileParameters = {
      initialVelocity: 25,
      launchAngle: 30,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    };

    const summary = calculateProjectileSummary(params);
    expect(summary.horizontalRange).toBeCloseTo(55.174911, 5);
    expect(summary.maximumHeight).toBeCloseTo(7.963812, 5);
    expect(summary.timeOfFlight).toBeCloseTo(2.54842, 5);
  });
});

describe("Test Group C — Horizontal launch from height", () => {
  it("computes elevated horizontal flight accurately", () => {
    const params: ProjectileParameters = {
      initialVelocity: 10,
      launchAngle: 0,
      initialHeight: 20,
      gravity: 10,
      mass: 1,
    };

    const summary = calculateProjectileSummary(params);
    expect(summary.timeOfFlight).toBeCloseTo(2, 10);
    expect(summary.horizontalRange).toBeCloseTo(20, 10);
    expect(summary.maximumHeight).toBeCloseTo(20, 10);
    expect(summary.timeToApex).toBeCloseTo(0, 10);
    expect(summary.impactVelocity.x).toBeCloseTo(10, 10);
    expect(summary.impactVelocity.y).toBeCloseTo(-20, 10);
    expect(summary.initialMechanicalEnergy).toBeCloseTo(250, 10);
  });
});

describe("Test Group D — Vertical launch", () => {
  it("produces zero horizontal velocity/range and zero speed at apex", () => {
    const params: ProjectileParameters = {
      initialVelocity: 20,
      launchAngle: 90,
      initialHeight: 0,
      gravity: 10,
      mass: 1,
    };

    const summary = calculateProjectileSummary(params);
    expect(summary.initialVelocityX).toBe(0);
    expect(summary.horizontalRange).toBe(0);
    expect(summary.maximumHeight).toBeCloseTo(20, 10);
    expect(summary.timeToApex).toBeCloseTo(2, 10);
    expect(summary.timeOfFlight).toBeCloseTo(4, 10);
    expect(summary.impactVelocity.y).toBeCloseTo(-20, 10);
    expect(summary.impactAngleDegrees).toBeCloseTo(-90, 10);

    const apexState = calculateProjectileState(params, summary.timeToApex);
    expect(apexState.speed).toBeCloseTo(0, 10);
    expect(apexState.directionDegrees).toBeNull();
  });
});

describe("Test Group E — Free fall", () => {
  it("models pure vertical free fall from rest accurately", () => {
    const params: ProjectileParameters = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 45,
      gravity: 10,
      mass: 2,
    };

    const summary = calculateProjectileSummary(params);
    const start = calculateProjectileState(params, 0);
    const impact = calculateProjectileState(params, summary.timeOfFlight);

    expect(summary.horizontalRange).toBe(0);
    expect(summary.maximumHeight).toBeCloseTo(45, 10);
    expect(summary.timeOfFlight).toBeCloseTo(3, 10);
    expect(summary.impactSpeed).toBeCloseTo(30, 10);

    expect(start.directionDegrees).toBeNull();
    expect(start.energy.potential).toBeCloseTo(900, 10);
    expect(start.energy.kinetic).toBeCloseTo(0, 10);
    expect(impact.energy.kinetic).toBeCloseTo(900, 10);
    expect(impact.energy.potential).toBeCloseTo(0, 10);
    expect(impact.directionDegrees).toBeCloseTo(-90, 10);
  });
});

describe("Test Group F — Gravity presets", () => {
  it("matches reference ranges for Earth, Moon, Mars, and Jupiter", () => {
    const base = { initialVelocity: 20, launchAngle: 45, initialHeight: 0, mass: 1 };

    const earth = calculateProjectileSummary({ ...base, gravity: GRAVITY_PRESETS.earth.gravity });
    const moon = calculateProjectileSummary({ ...base, gravity: GRAVITY_PRESETS.moon.gravity });
    const mars = calculateProjectileSummary({ ...base, gravity: GRAVITY_PRESETS.mars.gravity });
    const jupiter = calculateProjectileSummary({
      ...base,
      gravity: GRAVITY_PRESETS.jupiter.gravity,
    });

    expect(earth.horizontalRange).toBeCloseTo(40.7747, 4);
    expect(moon.horizontalRange).toBeCloseTo(246.9136, 4);
    expect(mars.horizontalRange).toBeCloseTo(107.8167, 4);
    expect(jupiter.horizontalRange).toBeCloseTo(16.1355, 4);

    expect(moon.horizontalRange).toBeGreaterThan(mars.horizontalRange);
    expect(mars.horizontalRange).toBeGreaterThan(earth.horizontalRange);
    expect(earth.horizontalRange).toBeGreaterThan(jupiter.horizontalRange);
  });
});

describe("Test Group G — Complementary angles", () => {
  it("produces equal ranges and distinct heights/durations at equal launch height", () => {
    const pairs: Array<[number, number]> = [
      [30, 60],
      [20, 70],
      [10, 80],
    ];

    for (const [low, high] of pairs) {
      const sLow = calculateProjectileSummary({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        launchAngle: low,
      });
      const sHigh = calculateProjectileSummary({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        launchAngle: high,
      });

      expect(sLow.horizontalRange).toBeCloseTo(sHigh.horizontalRange, 8);
      expect(sHigh.maximumHeight).toBeGreaterThan(sLow.maximumHeight);
      expect(sHigh.timeOfFlight).toBeGreaterThan(sLow.timeOfFlight);
    }
  });
});

describe("Test Group H — Maximum range at 45°", () => {
  it("yields the longest range at 45° when launch and landing heights match", () => {
    const optimal = calculateProjectileSummary({
      ...DEFAULT_PROJECTILE_PARAMETERS,
      launchAngle: 45,
    });

    for (const angle of [15, 30, 40, 50, 60, 75]) {
      const candidate = calculateProjectileSummary({
        ...DEFAULT_PROJECTILE_PARAMETERS,
        launchAngle: angle,
      });
      expect(optimal.horizontalRange).toBeGreaterThan(candidate.horizontalRange);
    }
  });
});

describe("Test Group I — Mass independence", () => {
  it("keeps kinematics identical while scaling energies linearly with mass", () => {
    const light: ProjectileParameters = { ...DEFAULT_PROJECTILE_PARAMETERS, mass: 1 };
    const heavy: ProjectileParameters = { ...DEFAULT_PROJECTILE_PARAMETERS, mass: 5 };

    const sLight = calculateProjectileSummary(light);
    const sHeavy = calculateProjectileSummary(heavy);

    expect(sHeavy.horizontalRange).toBe(sLight.horizontalRange);
    expect(sHeavy.maximumHeight).toBe(sLight.maximumHeight);
    expect(sHeavy.timeOfFlight).toBe(sLight.timeOfFlight);

    const t = sLight.timeOfFlight * 0.35;
    const stLight = calculateProjectileState(light, t);
    const stHeavy = calculateProjectileState(heavy, t);

    expect(stHeavy.position).toEqual(stLight.position);
    expect(stHeavy.velocity).toEqual(stLight.velocity);
    expect(stHeavy.energy.kinetic).toBeCloseTo(stLight.energy.kinetic * 5, 10);
    expect(stHeavy.energy.potential).toBeCloseTo(stLight.energy.potential * 5, 10);
    expect(stHeavy.energy.total).toBeCloseTo(stLight.energy.total * 5, 10);
  });
});

describe("Test Group J — Energy conservation", () => {
  it("conserves total mechanical energy across ground and elevated flights", () => {
    const cases: ProjectileParameters[] = [
      DEFAULT_PROJECTILE_PARAMETERS,
      { initialVelocity: 30, launchAngle: 60, initialHeight: 25, gravity: 9.81, mass: 2.5 },
      { initialVelocity: 12, launchAngle: 0, initialHeight: 40, gravity: 3.71, mass: 0.5 },
    ];

    for (const params of cases) {
      const summary = calculateProjectileSummary(params);
      const fractions = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];

      for (const f of fractions) {
        const state = calculateProjectileState(params, summary.timeOfFlight * f);
        expect(state.energy.total).toBeCloseTo(summary.initialMechanicalEnergy, 8);
      }
    }
  });
});

describe("Test Group K — Position and velocity invariants", () => {
  it("satisfies launch, apex, landing, and acceleration invariants", () => {
    const params: ProjectileParameters = {
      initialVelocity: 24,
      launchAngle: 52,
      initialHeight: 15,
      gravity: 9.81,
      mass: 1.5,
    };

    const summary = calculateProjectileSummary(params);
    const start = calculateProjectileState(params, 0);
    const apex = calculateProjectileState(params, summary.timeToApex);
    const landing = calculateProjectileState(params, summary.timeOfFlight);
    const afterLanding = calculateProjectileState(params, summary.timeOfFlight + 5);
    const beforeLaunch = calculateProjectileState(params, -2);

    expect(start.position).toEqual({ x: 0, y: params.initialHeight });
    expect(beforeLaunch).toEqual(start);
    expect(apex.velocity.y).toBeCloseTo(0, 10);
    expect(apex.position.y).toBeCloseTo(summary.maximumHeight, 10);
    expect(summary.timeToApex).toBeGreaterThanOrEqual(0);
    expect(summary.timeToApex).toBeLessThanOrEqual(summary.timeOfFlight);

    expect(landing.position.y).toBe(0);
    expect(landing.position.x).toBeCloseTo(summary.horizontalRange, 10);
    expect(afterLanding).toEqual(landing);

    expect(apex.velocity.x).toBeCloseTo(summary.initialVelocityX, 10);
    expect(landing.velocity.x).toBeCloseTo(summary.initialVelocityX, 10);
    expect(start.acceleration).toEqual({ x: 0, y: -params.gravity });
    expect(apex.acceleration).toEqual({ x: 0, y: -params.gravity });
    expect(landing.acceleration).toEqual({ x: 0, y: -params.gravity });
  });
});

describe("Test Group L — Boundary inputs", () => {
  it("produces finite values for zero velocity at ground and horizontal launch at ground", () => {
    const zeroAtGround = calculateProjectileSummary({
      initialVelocity: 0,
      launchAngle: 45,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    });
    expect(zeroAtGround.timeOfFlight).toBe(0);
    expect(zeroAtGround.horizontalRange).toBe(0);
    expect(zeroAtGround.maximumHeight).toBe(0);
    expect(zeroAtGround.impactAngleDegrees).toBeNull();

    const horizAtGround = calculateProjectileSummary({
      initialVelocity: 15,
      launchAngle: 0,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    });
    expect(horizAtGround.timeOfFlight).toBe(0);
    expect(horizAtGround.horizontalRange).toBe(0);
  });

  it("handles extreme valid MVP bounds with finite results", () => {
    const extremeCases: ProjectileParameters[] = [
      { initialVelocity: 200, launchAngle: 45, initialHeight: 1000, gravity: 0.1, mass: 1000 },
      { initialVelocity: 0.001, launchAngle: 0.1, initialHeight: 0, gravity: 100, mass: 0.01 },
      { initialVelocity: 200, launchAngle: 90, initialHeight: 1000, gravity: 100, mass: 0.01 },
    ];

    for (const params of extremeCases) {
      const summary = calculateProjectileSummary(params);
      expect(Number.isFinite(summary.horizontalRange)).toBe(true);
      expect(Number.isFinite(summary.maximumHeight)).toBe(true);
      expect(Number.isFinite(summary.timeOfFlight)).toBe(true);
      expect(Number.isFinite(summary.impactSpeed)).toBe(true);
      expect(Number.isFinite(summary.initialMechanicalEnergy)).toBe(true);
    }
  });
});
