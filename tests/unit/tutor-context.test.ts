import { describe, expect, it } from "vitest";
import {
  buildTutorSnapshotKey,
  buildTutorSnapshotSummary,
  reconstructServerPhysicsContext,
} from "@/lib/tutor/context";
import { getTutorSuggestions } from "@/lib/tutor/suggestions";
import type {
  PendulumTutorSnapshot,
  ProjectileTutorSnapshot,
  SpringTutorSnapshot,
} from "@/lib/tutor/types";

const BASE_PROJECTILE: ProjectileTutorSnapshot = {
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

const BASE_PENDULUM: PendulumTutorSnapshot = {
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

const BASE_SPRING: SpringTutorSnapshot = {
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

describe("tutor context construction", () => {
  it("ignores playback time and status in snapshot keys", () => {
    const keyReady = buildTutorSnapshotKey(BASE_PROJECTILE);
    const keyRunning = buildTutorSnapshotKey({
      ...BASE_PROJECTILE,
      elapsedTime: 1.42,
      playbackStatus: "running",
    });
    expect(keyReady).toBe(keyRunning);
  });

  it("changes snapshot key when parameters or environment change", () => {
    const baseKey = buildTutorSnapshotKey(BASE_PROJECTILE);
    const moonKey = buildTutorSnapshotKey({
      ...BASE_PROJECTILE,
      environment: "moon",
      parameters: { ...BASE_PROJECTILE.parameters, gravity: 1.62 },
    });
    expect(moonKey).not.toBe(baseKey);
  });

  it("reconstructs authoritative projectile physics without NaN or Infinity", () => {
    const ctx = reconstructServerPhysicsContext({
      ...BASE_PROJECTILE,
      elapsedTime: 1.44,
    });
    expect(ctx.lab).toBe("projectile");
    if (ctx.lab !== "projectile") return;
    expect(ctx.predictions.horizontalRange).toBeCloseTo(40.77, 1);
    expect(ctx.predictions.timeOfFlight).toBeGreaterThan(2.8);
    expect(Number.isFinite(ctx.currentState.kineticEnergy)).toBe(true);
    expect(Number.isFinite(ctx.currentState.potentialEnergy)).toBe(true);
  });

  it("handles elevated and stationary projectile launches safely", () => {
    const ctx = reconstructServerPhysicsContext({
      ...BASE_PROJECTILE,
      parameters: { ...BASE_PROJECTILE.parameters, initialVelocity: 0, initialHeight: 0 },
      elapsedTime: 5,
    });
    expect(ctx.lab).toBe("projectile");
    if (ctx.lab !== "projectile") return;
    expect(ctx.predictions.timeOfFlight).toBe(0);
    expect(ctx.predictions.horizontalRange).toBe(0);
    expect(ctx.currentState.directionDegrees).toBeNull();
  });

  it("reconstructs authoritative nonlinear pendulum physics", () => {
    const ctx = reconstructServerPhysicsContext(BASE_PENDULUM);
    expect(ctx.lab).toBe("pendulum");
    if (ctx.lab !== "pendulum") return;
    expect(ctx.predictions.nonlinearPeriod).toBeGreaterThan(ctx.predictions.smallAnglePeriod);
    expect(ctx.predictions.approximationErrorPercent).toBeGreaterThan(1);
    expect(ctx.predictions.isStationary).toBe(false);
  });

  it("reconstructs stationary pendulum state safely", () => {
    const ctx = reconstructServerPhysicsContext({
      ...BASE_PENDULUM,
      parameters: { ...BASE_PENDULUM.parameters, releaseAngle: 0, initialAngularVelocity: 0 },
    });
    expect(ctx.lab).toBe("pendulum");
    if (ctx.lab !== "pendulum") return;
    expect(ctx.predictions.isStationary).toBe(true);
    expect(ctx.currentState.speed).toBe(0);
  });

  it("reconstructs undamped, underdamped, and critical spring physics", () => {
    const undamped = reconstructServerPhysicsContext(BASE_SPRING);
    expect(undamped.lab).toBe("spring");
    if (undamped.lab === "spring") {
      expect(undamped.predictions.regime).toBe("undamped");
      expect(undamped.predictions.naturalPeriod).toBeCloseTo(1.405, 2);
      expect(undamped.currentState.dissipatedEnergy).toBe(0);
    }

    const underdamped = reconstructServerPhysicsContext({
      ...BASE_SPRING,
      parameters: { ...BASE_SPRING.parameters, dampingCoefficient: 1.5 },
      elapsedTime: 0.8,
    });
    expect(underdamped.lab).toBe("spring");
    if (underdamped.lab === "spring") {
      expect(underdamped.predictions.regime).toBe("underdamped");
      expect(underdamped.currentState.dissipatedEnergy).toBeGreaterThan(0);
    }

    const critical = reconstructServerPhysicsContext({
      ...BASE_SPRING,
      parameters: {
        ...BASE_SPRING.parameters,
        dampingCoefficient: 2 * Math.sqrt(20),
      },
    });
    expect(critical.lab).toBe("spring");
    if (critical.lab === "spring") {
      expect(critical.predictions.regime).toBe("critical");
    }
  });

  it("produces compact readable summaries for all labs", () => {
    expect(buildTutorSnapshotSummary(BASE_PROJECTILE)).toContain("Earth");
    expect(buildTutorSnapshotSummary(BASE_PENDULUM)).toContain("L=1.00 m");
    expect(buildTutorSnapshotSummary(BASE_SPRING)).toContain("k=20.0 N/m");
  });

  it("returns workspace- and regime-aware zero-API suggestions", () => {
    expect(getTutorSuggestions(BASE_PROJECTILE).length).toBeGreaterThanOrEqual(3);
    expect(
      getTutorSuggestions({ ...BASE_PROJECTILE, workspace: "compare" }).some((s) =>
        s.toLowerCase().includes("moon")
      )
    ).toBe(true);
    expect(
      getTutorSuggestions({
        ...BASE_PENDULUM,
        parameters: { ...BASE_PENDULUM.parameters, releaseAngle: 60 },
      }).some((s) => s.toLowerCase().includes("small-angle"))
    ).toBe(true);
    expect(
      getTutorSuggestions({
        ...BASE_SPRING,
        parameters: { ...BASE_SPRING.parameters, dampingCoefficient: 1.5 },
      }).some((s) => s.toLowerCase().includes("spiral"))
    ).toBe(true);
    expect(
      getTutorSuggestions({
        ...BASE_SPRING,
        parameters: { ...BASE_SPRING.parameters, dampingCoefficient: 15 },
      }).some((s) => s.toLowerCase().includes("does not oscillate"))
    ).toBe(true);
  });
});
