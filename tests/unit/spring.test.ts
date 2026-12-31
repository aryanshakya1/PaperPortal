import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPRING_PARAMETERS,
  calculateSpringPredictions,
  dampingRatioToCoefficient,
  evaluateSpringState,
  validateSpringParameters,
} from "@/lib/physics/spring";

describe("Spring-Mass — Default undamped oscillator (Tests A, B, C, D)", () => {
  it("matches independently derived analytical reference values", () => {
    const p = calculateSpringPredictions(DEFAULT_SPRING_PARAMETERS);
    expect(p.regime).toBe("undamped");
    expect(p.naturalOmega).toBeCloseTo(Math.sqrt(20), 8);
    expect(p.naturalOmega).toBeCloseTo(4.472136, 5);
    expect(p.naturalPeriod).toBeCloseTo(1.404963, 5);
    expect(p.naturalFrequency).toBeCloseTo(0.711763, 5);
    expect(p.criticalDamping).toBeCloseTo(2 * Math.sqrt(20), 8);
    expect(p.maxUndampedSpeed).toBeCloseTo(0.894427, 5);
    expect(p.maxUndampedAcceleration).toBeCloseTo(4, 8);
    expect(p.initialEnergy).toBeCloseTo(0.4, 8);
    expect(p.observationWindow).toBeCloseTo(7.024815, 4);

    const s0 = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, 0, p);
    expect(s0.springForce).toBeCloseTo(-4, 8);
    expect(s0.acceleration).toBeCloseTo(-4, 8);
    expect(s0.energy.potential).toBeCloseTo(0.4, 8);
    expect(s0.energy.kinetic).toBeCloseTo(0, 8);

    // Quarter period
    const sQ = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, p.naturalPeriod / 4, p);
    expect(sQ.displacement).toBeCloseTo(0, 8);
    expect(sQ.velocity).toBeCloseTo(-0.894427, 5);
    expect(sQ.energy.kinetic).toBeCloseTo(0.4, 8);
    expect(sQ.energy.potential).toBeCloseTo(0, 8);
    expect(sQ.springForce).toBeCloseTo(0, 8);

    // Half period
    const sH = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, p.naturalPeriod / 2, p);
    expect(sH.displacement).toBeCloseTo(-0.2, 8);
    expect(sH.velocity).toBeCloseTo(0, 8);
    expect(sH.springForce).toBeCloseTo(4, 8);

    // Full period
    const sF = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, p.naturalPeriod, p);
    expect(sF.displacement).toBeCloseTo(0.2, 8);
    expect(sF.velocity).toBeCloseTo(0, 8);
    expect(sF.completedCycles).toBe(1);
  });
});

describe("Spring-Mass — Scaling & invariance (Tests E, F, G, K, L, M)", () => {
  it("doubles period when mass quadruples and halves period when stiffness quadruples", () => {
    const t1 = calculateSpringPredictions(DEFAULT_SPRING_PARAMETERS).naturalPeriod;
    const tM4 = calculateSpringPredictions({ ...DEFAULT_SPRING_PARAMETERS, mass: 4 }).naturalPeriod;
    const tK80 = calculateSpringPredictions({ ...DEFAULT_SPRING_PARAMETERS, springConstant: 80 }).naturalPeriod;
    expect(tM4 / t1).toBeCloseTo(2, 10);
    expect(tK80 / t1).toBeCloseTo(0.5, 10);
  });

  it("keeps natural period independent of amplitude while scaling energy 9×", () => {
    const p1 = calculateSpringPredictions({ ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: 0.1 });
    const p3 = calculateSpringPredictions({ ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: 0.3 });
    expect(p1.naturalPeriod).toBe(p3.naturalPeriod);
    expect(p3.initialEnergy / p1.initialEnergy).toBeCloseTo(9, 10);
  });

  it("handles zero displacement with nonzero velocity, stationary equilibrium, and compressed spring", () => {
    const velOnly = { ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: 0, initialVelocity: 1 };
    const pv = calculateSpringPredictions(velOnly);
    expect(pv.isStationary).toBe(false);
    expect(pv.initialEnergy).toBeCloseTo(0.5, 8);
    const sv = evaluateSpringState(velOnly, 0.05, pv);
    expect(sv.displacement).toBeGreaterThan(0);

    const rest = { ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: 0, initialVelocity: 0 };
    const sr = evaluateSpringState(rest, 2.5);
    expect(sr.displacement).toBe(0);
    expect(sr.velocity).toBe(0);
    expect(sr.netForce).toBe(0);
    expect(sr.energy.initial).toBe(0);

    const comp = evaluateSpringState({ ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: -0.2 }, 0);
    expect(comp.springForce).toBeCloseTo(4, 8);
    expect(comp.acceleration).toBeCloseTo(4, 8);
  });
});

describe("Spring-Mass — Damping regimes & continuity (Tests H, I, J, N)", () => {
  it("matches underdamped, critical, and overdamped exact analytical formulas", () => {
    // Underdamped: m=1, k=25, c=2, x0=0.2
    const underP = { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: 0, dampingCoefficient: 2 };
    const under = calculateSpringPredictions(underP);
    expect(under.regime).toBe("underdamped");
    expect(under.dampingRatio).toBeCloseTo(0.2, 8);
    expect(under.dampedOmega).toBeCloseTo(Math.sqrt(24), 8);
    expect(under.dampedPeriod).toBeCloseTo(1.28255, 4);

    // Critical: m=1, k=25, c=10, x0=0.2
    const critP = { ...underP, dampingCoefficient: 10 };
    const crit = calculateSpringPredictions(critP);
    expect(crit.regime).toBe("critical");
    expect(crit.dampedPeriod).toBeNull();
    const sc1 = evaluateSpringState(critP, 1, crit);
    expect(sc1.displacement).toBeCloseTo(0.2 * (1 + 5) * Math.exp(-5), 8);
    expect(sc1.velocity).toBeCloseTo(-5 * 1 * Math.exp(-5), 8);

    // Overdamped: m=1, k=25, c=20, x0=0.2
    const overP = { ...underP, dampingCoefficient: 20 };
    const over = calculateSpringPredictions(overP);
    expect(over.regime).toBe("overdamped");
    const so1 = evaluateSpringState(overP, 1, over);
    expect(so1.displacement).toBeGreaterThan(sc1.displacement);
    expect(so1.displacement).toBeGreaterThan(0);
  });

  it("remains continuous across near-critical damping boundaries (ζ = 0.999999, 1, 1.000001)", () => {
    const base = { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: 0 };
    const cUnder = dampingRatioToCoefficient(0.999999, 1, 25);
    const cCrit = dampingRatioToCoefficient(1, 1, 25);
    const cOver = dampingRatioToCoefficient(1.000001, 1, 25);

    for (const t of [0.1, 0.5, 1.0, 2.0]) {
      const xU = evaluateSpringState({ ...base, dampingCoefficient: cUnder }, t).displacement;
      const xC = evaluateSpringState({ ...base, dampingCoefficient: cCrit }, t).displacement;
      const xO = evaluateSpringState({ ...base, dampingCoefficient: cOver }, t).displacement;
      expect(Math.abs(xU - xC)).toBeLessThan(1e-5);
      expect(Math.abs(xO - xC)).toBeLessThan(1e-5);
    }
  });
});

describe("Spring-Mass — Energy, dissipation integral, force identity & phase space (Tests O, P, Q, R, S)", () => {
  it("conserves undamped energy and satisfies phase-space ellipse invariant over 100 full periods", () => {
    const p = calculateSpringPredictions(DEFAULT_SPRING_PARAMETERS);
    let maxDrift = 0;
    const A2 = DEFAULT_SPRING_PARAMETERS.initialDisplacement ** 2;

    for (let i = 0; i <= 400; i++) {
      const t = (p.naturalPeriod * 100 * i) / 400;
      const s = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, t, p);
      const drift = Math.abs(s.energy.mechanical - p.initialEnergy) / p.initialEnergy;
      if (drift > maxDrift) maxDrift = drift;
      const ellipse = s.displacement ** 2 + (s.velocity / p.naturalOmega) ** 2;
      expect(ellipse).toBeCloseTo(A2, 10);
    }
    expect(maxDrift).toBeLessThan(1e-8);
  });

  it("matches E₀ - E_mech against an independent trapezoidal integral of c v²", () => {
    const params = { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: 0, dampingCoefficient: 2 };
    const pred = calculateSpringPredictions(params);
    const tEnd = 2.0;
    const steps = 2000;
    const dt = tEnd / steps;
    let integral = 0;
    let prevPower = evaluateSpringState(params, 0, pred).energy.dissipatedPower;

    for (let i = 1; i <= steps; i++) {
      const s = evaluateSpringState(params, i * dt, pred);
      integral += 0.5 * (prevPower + s.energy.dissipatedPower) * dt;
      prevPower = s.energy.dissipatedPower;
      // Force identity & opposition check
      expect(s.netForce).toBeCloseTo(s.springForce + s.dampingForce, 10);
      expect(s.netForce).toBeCloseTo(params.mass * s.acceleration, 10);
      expect(s.dampingForce * s.velocity).toBeLessThanOrEqual(1e-12);
    }

    const endState = evaluateSpringState(params, tEnd, pred);
    expect(integral).toBeCloseTo(endState.energy.dissipated, 4);
  });

  it("rejects invalid parameters and handles extreme valid damping cleanly", () => {
    expect(validateSpringParameters({ ...DEFAULT_SPRING_PARAMETERS, mass: 0 }).success).toBe(false);
    expect(validateSpringParameters({ ...DEFAULT_SPRING_PARAMETERS, springConstant: -5 }).success).toBe(false);
    expect(validateSpringParameters({ ...DEFAULT_SPRING_PARAMETERS, initialDisplacement: 2 }).success).toBe(false);

    const extreme = { mass: 0.05, springConstant: 500, initialDisplacement: 1, initialVelocity: 5, dampingCoefficient: dampingRatioToCoefficient(5, 0.05, 500) };
    const s = evaluateSpringState(extreme, 10);
    expect(Number.isFinite(s.displacement)).toBe(true);
    expect(Number.isFinite(s.velocity)).toBe(true);
    expect(Math.abs(s.displacement)).toBeLessThan(1e-2);
  });
});
