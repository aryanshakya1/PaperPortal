import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPRING_PARAMETERS,
  calculateSpringPredictions,
  dampingRatioToCoefficient,
  evaluateSpringState,
} from "@/lib/physics/spring";
import {
  INITIAL_SPRING_LAB_STATE,
  formatEnergyPercent,
  springLabReducer,
} from "@/lib/lab/spring-lab";

describe("Phase 08.1 — Defaults vs Reset lifecycle", () => {
  it("restores full default parameters from stationary state while Reset keeps parameters", () => {
    const stationary = springLabReducer(INITIAL_SPRING_LAB_STATE, {
      type: "LOAD_EXPERIMENT",
      parameters: {
        mass: 3.5,
        springConstant: 45,
        initialDisplacement: 0,
        initialVelocity: 0,
        dampingCoefficient: 10,
      },
    });

    const resetOnly = springLabReducer(stationary, { type: "RESET_PLAYBACK" });
    expect(resetOnly.parameters.mass).toBe(3.5);
    expect(resetOnly.parameters.initialDisplacement).toBe(0);
    expect(resetOnly.status).toBe("ready");

    const restored = springLabReducer(stationary, { type: "RESET_PARAMETERS" });
    expect(restored.parameters).toEqual(DEFAULT_SPRING_PARAMETERS);
    expect(restored.elapsedTime).toBe(0);
    expect(restored.status).toBe("ready");
  });
});

describe("Phase 08.1 — Adaptive remaining-energy percentage precision", () => {
  it("formats zero, tiny positive, small, mid, near-100, and exact 100% accurately", () => {
    expect(formatEnergyPercent(0, 0)).toBe("—");
    expect(formatEnergyPercent(0, 0.4)).toBe("0%");
    expect(formatEnergyPercent(0.4 * 0.00000012, 0.4)).toBe("<0.01%");
    expect(formatEnergyPercent(0.4 * 0.00395, 0.4)).toBe("0.40%");
    expect(formatEnergyPercent(0.4 * 0.01684, 0.4)).toBe("1.68%");
    expect(formatEnergyPercent(0.4 * 0.6245, 0.4)).toBe("62.5%");
    expect(formatEnergyPercent(0.4 * 0.9995, 0.4)).toBe("99.95%");
    expect(formatEnergyPercent(0.4, 0.4)).toBe("100%");
  });

  it("matches default comparison energies at t = 2.40 s", () => {
    const base = DEFAULT_SPRING_PARAMETERS;
    const undamped = evaluateSpringState(base, 2.4);
    const under = evaluateSpringState({ ...base, dampingCoefficient: dampingRatioToCoefficient(0.2, 1, 20) }, 2.4);
    const crit = evaluateSpringState({ ...base, dampingCoefficient: dampingRatioToCoefficient(1, 1, 20) }, 2.4);
    const over = evaluateSpringState({ ...base, dampingCoefficient: dampingRatioToCoefficient(2, 1, 20) }, 2.4);

    expect(formatEnergyPercent(undamped.energy.mechanical, 0.4)).toBe("100%");
    expect(formatEnergyPercent(under.energy.mechanical, 0.4)).toBe("1.68%");
    expect(formatEnergyPercent(crit.energy.mechanical, 0.4)).toBe("<0.01%");
    expect(formatEnergyPercent(over.energy.mechanical, 0.4)).toBe("0.40%");
  });
});

describe("Phase 08.1 — Opposing forces cancellation & nonzero initial velocity cases", () => {
  it("cancels opposing spring and damping forces cleanly (kx + cv = 0 => F_net = 0)", () => {
    const params = { mass: 1, springConstant: 20, initialDisplacement: 0.1, initialVelocity: -1, dampingCoefficient: 2 };
    const s0 = evaluateSpringState(params, 0);
    expect(s0.springForce).toBeCloseTo(-2, 10);
    expect(s0.dampingForce).toBeCloseTo(2, 10);
    expect(Math.abs(s0.netForce)).toBeLessThan(1e-12);
    expect(Math.abs(s0.acceleration)).toBeLessThan(1e-12);
  });

  it("models damped equilibrium crossing with nonzero damping force and critical crossing at t=0.2 s", () => {
    const dampedCross = evaluateSpringState(
      { mass: 1, springConstant: 20, initialDisplacement: 0, initialVelocity: 1, dampingCoefficient: 2 },
      0
    );
    expect(dampedCross.springForce).toBe(0);
    expect(dampedCross.dampingForce).toBe(-2);
    expect(dampedCross.netForce).toBe(-2);
    expect(dampedCross.energy.dissipatedPower).toBe(2);

    const critCross = evaluateSpringState(
      { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: -2, dampingCoefficient: 10 },
      0.2
    );
    expect(Math.abs(critCross.displacement)).toBeLessThan(1e-10);
  });

  it("reports exact near-critical continuity and undamped energy conservation", () => {
    const base = { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: -0.5 };
    const cU = dampingRatioToCoefficient(0.999999, 1, 25);
    const cC = dampingRatioToCoefficient(1, 1, 25);
    const cO = dampingRatioToCoefficient(1.000001, 1, 25);
    let maxDx = 0;
    let maxDv = 0;
    for (const t of [0, 0.01, 0.1, 0.5, 1, 2, 5]) {
      const sU = evaluateSpringState({ ...base, dampingCoefficient: cU }, t);
      const sC = evaluateSpringState({ ...base, dampingCoefficient: cC }, t);
      const sO = evaluateSpringState({ ...base, dampingCoefficient: cO }, t);
      maxDx = Math.max(maxDx, Math.abs(sU.displacement - sC.displacement), Math.abs(sO.displacement - sC.displacement));
      maxDv = Math.max(maxDv, Math.abs(sU.velocity - sC.velocity), Math.abs(sO.velocity - sC.velocity));
    }
    expect(maxDx).toBeLessThan(1e-5);
    expect(maxDv).toBeLessThan(1e-5);

    const pred = calculateSpringPredictions(DEFAULT_SPRING_PARAMETERS);
    let maxRelDrift = 0;
    for (let i = 0; i <= 400; i++) {
      const s = evaluateSpringState(DEFAULT_SPRING_PARAMETERS, (pred.naturalPeriod * 100 * i) / 400, pred);
      maxRelDrift = Math.max(maxRelDrift, Math.abs(s.energy.mechanical - pred.initialEnergy) / pred.initialEnergy);
    }
    expect(maxRelDrift).toBeLessThan(1e-12);
  });
});
