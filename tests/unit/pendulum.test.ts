import { describe, expect, it } from "vitest";
import { GRAVITY_PRESETS, degreesToRadians } from "@/lib/physics";
import {
  DEFAULT_PENDULUM_PARAMETERS,
  calculateNonlinearPeriod,
  calculatePendulumPredictions,
  calculateSmallAnglePeriod,
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
  validatePendulumParameters,
} from "@/lib/physics/pendulum";

describe("Simple Pendulum — Analytical reference values (Group A)", () => {
  it("matches independently derived reference values for L=1 m, θ₀=30°, m=1 kg, g=9.81 m/s²", () => {
    const p = calculatePendulumPredictions(DEFAULT_PENDULUM_PARAMETERS);

    expect(p.isStationary).toBe(false);
    expect(p.smallAnglePeriod).toBeCloseTo(2.00606668, 5);
    expect(p.nonlinearPeriod).toBeCloseTo(2.0409, 3);
    expect(p.frequency).toBeCloseTo(0.490, 2);
    expect(p.maxHeight).toBeCloseTo(1 - Math.cos(degreesToRadians(30)), 8);
    expect(p.maxHeight).toBeCloseTo(0.13397, 4);
    expect(p.maxSpeed).toBeCloseTo(Math.sqrt(2 * 9.81 * 0.133974596), 5);
    expect(p.maxSpeed).toBeCloseTo(1.6213, 3);
    expect(p.initialEnergy).toBeCloseTo(1.3143, 3);
    expect(p.initialAngularAcceleration).toBeCloseTo(-4.905, 6);
    expect(p.initialTension).toBeCloseTo(9.81 * Math.cos(degreesToRadians(30)), 5);
    expect(p.initialTension).toBeCloseTo(8.4957, 3);
    expect(p.approximationErrorPercent).toBeGreaterThan(1.5);
    expect(p.approximationErrorPercent).toBeLessThan(2.0);
  });
});

describe("Simple Pendulum — Scaling & invariance (Groups B, C, D, E)", () => {
  it("is strictly independent of mass for kinematics while scaling energy and tension by 5×", () => {
    const p1 = { ...DEFAULT_PENDULUM_PARAMETERS, mass: 1 };
    const p5 = { ...DEFAULT_PENDULUM_PARAMETERS, mass: 5 };
    const t1 = generatePendulumTrajectory(p1);
    const t5 = generatePendulumTrajectory(p5);

    expect(t1.predictions.nonlinearPeriod).toBe(t5.predictions.nonlinearPeriod);
    expect(t5.predictions.initialEnergy).toBeCloseTo(t1.predictions.initialEnergy * 5, 10);
    expect(t5.predictions.initialTension).toBeCloseTo(t1.predictions.initialTension * 5, 10);

    const s1 = samplePendulumStateAtTime(t1, 0.73);
    const s5 = samplePendulumStateAtTime(t5, 0.73);
    expect(s5.angleRad).toBeCloseTo(s1.angleRad, 10);
    expect(s5.angularVelocity).toBeCloseTo(s1.angularVelocity, 10);
    expect(s5.energy.total).toBeCloseTo(s1.energy.total * 5, 8);
    expect(s5.tension).toBeCloseTo(s1.tension * 5, 8);
  });

  it("doubles period when length quadruples (1 m vs 4 m)", () => {
    const t1 = calculateNonlinearPeriod(1, 9.81, 30);
    const t4 = calculateNonlinearPeriod(4, 9.81, 30);
    expect(t4 / t1).toBeCloseTo(2, 10);
  });

  it("scales period inversely with sqrt(g) between Earth and Moon", () => {
    const tEarth = calculateNonlinearPeriod(1, GRAVITY_PRESETS.earth.gravity, 30);
    const tMoon = calculateNonlinearPeriod(1, GRAVITY_PRESETS.moon.gravity, 30);
    expect(tMoon / tEarth).toBeCloseTo(
      Math.sqrt(GRAVITY_PRESETS.earth.gravity / GRAVITY_PRESETS.moon.gravity),
      10
    );
  });

  it("increases nonlinear period with amplitude while small-angle period remains constant", () => {
    const small = calculateSmallAnglePeriod(1, 9.81);
    const t5 = calculateNonlinearPeriod(1, 9.81, 5);
    const t30 = calculateNonlinearPeriod(1, 9.81, 30);
    const t60 = calculateNonlinearPeriod(1, 9.81, 60);
    const t90 = calculateNonlinearPeriod(1, 9.81, 90);

    expect(t5).toBeGreaterThan(small);
    expect(t30).toBeGreaterThan(t5);
    expect(t60).toBeGreaterThan(t30);
    expect(t90).toBeGreaterThan(t60);
    expect(t90).toBeCloseTo(2.3679, 3);
  });
});

describe("Simple Pendulum — Phase points & energy conservation (Groups F, G, H, I, J, K, M)", () => {
  it("matches quarter-, half-, and full-period turning points and equilibrium crossing", () => {
    const traj = generatePendulumTrajectory(DEFAULT_PENDULUM_PARAMETERS);
    const T = traj.predictions.nonlinearPeriod;

    const quarter = samplePendulumStateAtTime(traj, T / 4);
    expect(quarter.angleDeg).toBeCloseTo(0, 1);
    expect(quarter.speed).toBeCloseTo(traj.predictions.maxSpeed, 3);
    expect(quarter.energy.kinetic).toBeCloseTo(traj.predictions.initialEnergy, 3);
    expect(quarter.energy.potential).toBeCloseTo(0, 3);
    expect(quarter.tension).toBeGreaterThan(9.81);

    const half = samplePendulumStateAtTime(traj, T / 2);
    expect(half.angleDeg).toBeCloseTo(-30, 1);
    expect(half.angularVelocity).toBeCloseTo(0, 2);

    const full = samplePendulumStateAtTime(traj, T);
    expect(full.angleDeg).toBeCloseTo(30, 1);
    expect(full.angularVelocity).toBeCloseTo(0, 2);
    expect(full.completedCycles).toBe(1);
  });

  it("conserves mechanical energy below 0.01% relative drift across 20 full periods", () => {
    const defaultPred = calculatePendulumPredictions(DEFAULT_PENDULUM_PARAMETERS);
    const longDefault = generatePendulumTrajectory(DEFAULT_PENDULUM_PARAMETERS, {
      duration: defaultPred.nonlinearPeriod * 20,
      samplesPerCycle: 48,
    });
    expect(longDefault.maxRelativeEnergyDriftPercent).toBeLessThan(0.01);

    // High amplitude (85°)
    const highAmpParams = { ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 85 };
    const highAmpPred = calculatePendulumPredictions(highAmpParams);
    const highAmp = generatePendulumTrajectory(highAmpParams, {
      duration: highAmpPred.nonlinearPeriod * 10,
      samplesPerCycle: 48,
    });
    expect(highAmp.maxRelativeEnergyDriftPercent).toBeLessThan(0.01);

    // Extreme valid g/L ratio (L = 0.1 m, g = 100 m/s²)
    const extremeParams = { length: 0.1, releaseAngle: 60, mass: 2, gravity: 100 };
    const extremePred = calculatePendulumPredictions(extremeParams);
    const extreme = generatePendulumTrajectory(extremeParams, {
      duration: extremePred.nonlinearPeriod * 5,
      samplesPerCycle: 48,
    });
    expect(extreme.maxRelativeEnergyDriftPercent).toBeLessThan(0.01);
  });

  it("handles zero-angle stationary equilibrium safely", () => {
    const zeroParams = { ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 0 };
    const traj = generatePendulumTrajectory(zeroParams);
    expect(traj.predictions.isStationary).toBe(true);
    expect(traj.duration).toBe(0);
    const s = samplePendulumStateAtTime(traj, 5);
    expect(s.angleDeg).toBe(0);
    expect(s.angularVelocity).toBe(0);
    expect(s.energy.total).toBe(0);
    expect(s.tension).toBeCloseTo(9.81, 8);
    expect(s.completedCycles).toBe(0);
  });

  it("preserves mirror symmetry between +30° and -30° release angles", () => {
    const pos = generatePendulumTrajectory({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 30 });
    const neg = generatePendulumTrajectory({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: -30 });
    const sp = samplePendulumStateAtTime(pos, 0.4);
    const sn = samplePendulumStateAtTime(neg, 0.4);
    expect(sn.angleRad).toBeCloseTo(-sp.angleRad, 10);
    expect(sn.angularVelocity).toBeCloseTo(-sp.angularVelocity, 10);
    expect(sn.energy.total).toBeCloseTo(sp.energy.total, 10);
  });

  it("is strictly deterministic across repeated arbitrary-time queries", () => {
    const traj = generatePendulumTrajectory(DEFAULT_PENDULUM_PARAMETERS);
    const a = samplePendulumStateAtTime(traj, 3.17);
    const b = samplePendulumStateAtTime(traj, 0.12);
    const c = samplePendulumStateAtTime(traj, 3.17);
    expect(c).toEqual(a);
    expect(b.time).toBeCloseTo(0.12, 10);
  });
});

describe("Simple Pendulum — Validation (Group L)", () => {
  it("rejects invalid length, angle, mass, and gravity values", () => {
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, length: 0 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, length: 12 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 95 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: -91 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, mass: 0 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, gravity: -9.81 }).success).toBe(false);
    expect(validatePendulumParameters({ ...DEFAULT_PENDULUM_PARAMETERS, length: Number.NaN }).success).toBe(false);
  });
});
