import { describe, expect, it } from "vitest";
import {
  buildTutorSnapshotKey,
  reconstructServerPhysicsContext,
} from "@/lib/tutor/context";
import { validateAndBuildExperimentAction } from "@/lib/tutor/experiment-actions";
import {
  buildQuantityRegistryFromServerContext,
  detectUnitContradictions,
  resolveQuantityReferences,
} from "@/lib/tutor/quantities";
import { rawTutorModelResponseSchema } from "@/lib/tutor/schemas";
import type {
  PendulumTutorSnapshot,
  ProjectileTutorSnapshot,
  SpringTutorSnapshot,
} from "@/lib/tutor/types";

const PROJ: ProjectileTutorSnapshot = {
  lab: "projectile",
  workspace: "simulation",
  environment: "earth",
  parameters: {
    initialVelocity: 20,
    launchAngle: 45,
    initialHeight: 0,
    gravity: 9.81,
    mass: 1,
  },
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
};

const PEND: PendulumTutorSnapshot = {
  lab: "pendulum",
  workspace: "simulation",
  environment: "earth",
  parameters: {
    length: 1,
    releaseAngle: 30,
    mass: 1,
    gravity: 9.81,
    initialAngularVelocity: 0,
  },
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
};

const SPRING_UNDAMPED: SpringTutorSnapshot = {
  lab: "spring",
  workspace: "simulation",
  parameters: {
    mass: 1,
    springConstant: 20,
    initialDisplacement: 0.2,
    initialVelocity: 0,
    dampingCoefficient: 0,
  },
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
};

const SPRING_CRITICAL: SpringTutorSnapshot = {
  lab: "spring",
  workspace: "simulation",
  parameters: {
    mass: 1,
    springConstant: 20,
    initialDisplacement: 0.2,
    initialVelocity: 0,
    dampingCoefficient: 2 * Math.sqrt(20),
  },
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
};

describe("scientific quantity registry and grounding", () => {
  it("resolves canonical projectile quantities with SI units", () => {
    const reg = buildQuantityRegistryFromServerContext(reconstructServerPhysicsContext(PROJ));
    expect(reg.range?.unit).toBe("m");
    expect(reg.range?.formatted).toBe("40.77 m");
    expect(reg.timeOfFlight?.unit).toBe("s");
    expect(reg.initialVelocity?.unit).toBe("m/s");
    expect(reg.gravity?.unit).toBe("m/s²");
    expect(reg.totalEnergy?.unit).toBe("J");
  });

  it("resolves canonical pendulum quantities and exact nonlinear period", () => {
    const reg = buildQuantityRegistryFromServerContext(reconstructServerPhysicsContext(PEND));
    expect(reg.nonlinearPeriod?.unit).toBe("s");
    expect(reg.nonlinearPeriod?.formatted).toBe("2.041 s");
    expect(reg.smallAnglePeriod?.formatted).toBe("2.006 s");
    expect(reg.tension?.unit).toBe("N");
    expect(reg.approximationErrorPercent?.unit).toBe("%");
  });

  it("omits undefined damped period for critically damped springs", () => {
    const reg = buildQuantityRegistryFromServerContext(
      reconstructServerPhysicsContext(SPRING_CRITICAL)
    );
    expect(reg.dampedPeriod).toBeUndefined();
    expect(reg.dampingRatio?.unit).toBe("");
    expect(reg.dampingRatio?.dimension).toBe("dimensionless");
    expect(reg.dissipatedPower?.unit).toBe("W");
  });

  it("resolves current and proposed references from a validated experiment", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Double velocity",
        reason: "Quadruple range",
        changes: { initialVelocity: 40 },
      },
      PROJ
    );
    expect(action).not.toBeNull();
    const resolved = resolveQuantityReferences(
      [
        { source: "current", quantity: "range" },
        { source: "proposed", quantity: "range" },
        { source: "current", quantity: "notARealQuantity" },
      ],
      PROJ,
      action
    );
    expect(resolved).toHaveLength(2);
    expect(resolved[0]?.formatted).toBe("40.77 m");
    expect(resolved[1]?.formatted).toBe("163.10 m");
  });

  it("drops proposed references when no validated experiment exists", () => {
    const resolved = resolveQuantityReferences(
      [
        { source: "current", quantity: "range" },
        { source: "proposed", quantity: "range" },
      ],
      PROJ,
      null
    );
    expect(resolved).toHaveLength(1);
    expect(resolved[0]?.source).toBe("current");
  });

  it("deduplicates repeated quantity references", () => {
    const resolved = resolveQuantityReferences(
      [
        { source: "current", quantity: "naturalPeriod" },
        { source: "current", quantity: "naturalPeriod" },
      ],
      SPRING_UNDAMPED,
      null
    );
    expect(resolved).toHaveLength(1);
    expect(resolved[0]?.formatted).toBe("1.405 s");
  });

  it("catches all known physical unit contradiction examples", () => {
    const cases: readonly [string, string][] = [
      ["The horizontal range becomes 163.10 seconds.", "m"],
      ["The natural period is 1.405 metres.", "s"],
      ["The velocity is 20 kg.", "m/s"],
      ["The spring force is 4 joules.", "N"],
      ["The total energy is 0.4 newtons.", "J"],
      ["Gravity is 9.81 m/s on Earth.", "m/s²"],
      ["The damping ratio is 0.2 N·s/m.", "dimensionless"],
      ["Dissipation power is 2 joules.", "W"],
      ["The natural frequency is 1.405 seconds.", "Hz"],
    ];

    for (const [text, expectedUnit] of cases) {
      const found = detectUnitContradictions(text);
      expect(found.length, `Expected contradiction for: ${text}`).toBeGreaterThanOrEqual(1);
      expect(found[0]?.expectedUnit).toBe(expectedUnit);
    }
  });

  it("preserves valid shared numeric values with distinct dimensions", () => {
    const cleanText =
      "The bob has a mass of 1 kg, a string length of 1 m, and elapsed time is 1 s. Range is 40.77 m, period is 1.405 s, gravity is 9.81 m/s², energy is 0.4 J, force is 4 N.";
    expect(detectUnitContradictions(cleanText)).toHaveLength(0);
  });

  it("differentiates discovery scenarios in snapshot keys while ignoring elapsed time", () => {
    const k1 = buildTutorSnapshotKey({ ...SPRING_UNDAMPED, activeDiscovery: "stiffer-spring" });
    const k2 = buildTutorSnapshotKey({ ...SPRING_UNDAMPED, activeDiscovery: "heavier-mass" });
    const k1Later = buildTutorSnapshotKey({
      ...SPRING_UNDAMPED,
      activeDiscovery: "stiffer-spring",
      elapsedTime: 1.25,
      playbackStatus: "running",
    });
    expect(k1).not.toBe(k2);
    expect(k1).toBe(k1Later);
  });

  it("serializes default pendulum context without NaN, Infinity, or undefined", () => {
    const ctx = reconstructServerPhysicsContext(PEND);
    const json = JSON.stringify(ctx);
    expect(json).not.toContain("NaN");
    expect(json).not.toContain("Infinity");
    expect(ctx.lab).toBe("pendulum");
    if (ctx.lab === "pendulum") {
      expect(ctx.predictions.nonlinearPeriod).toBeCloseTo(2.041, 2);
      expect(ctx.predictions.smallAnglePeriod).toBeCloseTo(2.006, 2);
    }
  });

  it("validates model response schema with quantityReferences", () => {
    const ok = rawTutorModelResponseSchema.safeParse({
      answer: "Doubling launch speed quadruples the ideal horizontal range.",
      equations: [{ label: "Range", latex: "R = \\frac{v_0^2 \\sin(2\\theta)}{g}" }],
      quantityReferences: [
        { source: "current", quantity: "range" },
        { source: "proposed", quantity: "range" },
      ],
      experiment: null,
      followUpQuestions: [],
    });
    expect(ok.success).toBe(true);

    const badSource = rawTutorModelResponseSchema.safeParse({
      answer: "Test",
      quantityReferences: [{ source: "guessed", quantity: "range" }],
    });
    expect(badSource.success).toBe(false);
  });

  it("validates pendulum length 1 -> 4 m doubling period deterministically", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Quadruple string length",
        reason: "Period scales with sqrt(L).",
        changes: { length: 4 },
      },
      PEND
    );
    expect(action).not.toBeNull();
    const resolved = resolveQuantityReferences(
      [
        { source: "current", quantity: "nonlinearPeriod" },
        { source: "proposed", quantity: "nonlinearPeriod" },
      ],
      PEND,
      action
    );
    expect(resolved[0]?.formatted).toBe("2.041 s");
    expect(resolved[1]?.formatted).toBe("4.082 s");
  });

  it("validates spring stiffness 20 -> 80 N/m halving natural period", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Quadruple stiffness",
        reason: "Frequency doubles and period halves.",
        changes: { springConstant: 80 },
      },
      SPRING_UNDAMPED
    );
    expect(action).not.toBeNull();
    const resolved = resolveQuantityReferences(
      [
        { source: "current", quantity: "naturalPeriod" },
        { source: "proposed", quantity: "naturalPeriod" },
        { source: "current", quantity: "initialEnergy" },
        { source: "proposed", quantity: "initialEnergy" },
      ],
      SPRING_UNDAMPED,
      action
    );
    expect(resolved[0]?.formatted).toBe("1.405 s");
    expect(resolved[1]?.formatted).toBe("0.702 s");
    expect(resolved[2]?.formatted).toBe("0.400 J");
    expect(resolved[3]?.formatted).toBe("1.600 J");
  });
});
