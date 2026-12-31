import { describe, expect, it } from "vitest";
import { buildTutorSnapshotKey } from "@/lib/tutor/context";
import {
  isExperimentActionStale,
  validateAndBuildExperimentAction,
} from "@/lib/tutor/experiment-actions";
import type {
  PendulumTutorSnapshot,
  ProjectileTutorSnapshot,
  SpringTutorSnapshot,
} from "@/lib/tutor/types";

const PROJECTILE_SNAP: ProjectileTutorSnapshot = {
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

const PENDULUM_SNAP: PendulumTutorSnapshot = {
  lab: "pendulum",
  workspace: "simulation",
  environment: "earth",
  parameters: {
    length: 1,
    releaseAngle: 15,
    mass: 1,
    gravity: 9.81,
    initialAngularVelocity: 0,
  },
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
};

const SPRING_SNAP: SpringTutorSnapshot = {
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

describe("tutor experiment action validation", () => {
  it("validates projectile velocity doubling and computes deterministic range", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Double initial velocity",
        reason: "Range scales with the square of launch speed on level ground.",
        changes: { initialVelocity: 40 },
      },
      PROJECTILE_SNAP,
      "exp-vel"
    );
    expect(action).not.toBeNull();
    expect(action?.patch.lab).toBe("projectile");
    expect(action?.changes[0]?.after).toBe("40.0 m/s");
    // Range quadruples from ~40.77 m to ~163.10 m
    expect(action?.predictions[0]?.after).toContain("163.10");
  });

  it("maps environment presets to authoritative gravity values", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Switch to Moon gravity",
        reason: "Lower gravity increases flight time and range.",
        changes: { environmentPreset: "moon" },
      },
      PROJECTILE_SNAP
    );
    expect(action).not.toBeNull();
    if (action?.patch.lab === "projectile") {
      expect(action.patch.nextEnvironment).toBe("moon");
      expect(action.patch.nextParameters.gravity).toBeCloseTo(1.62, 2);
    }
  });

  it("rejects out-of-range projectile parameters", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Extreme velocity",
        reason: "Test bounds",
        changes: { initialVelocity: 9999 },
      },
      PROJECTILE_SNAP
    );
    expect(action).toBeNull();
  });

  it("rejects no-op suggestions that do not change any parameter", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Same velocity",
        reason: "No change",
        changes: { initialVelocity: 20 },
      },
      PROJECTILE_SNAP
    );
    expect(action).toBeNull();
  });

  it("validates pendulum angle increase and updates small-angle error prediction", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Increase release angle to 60°",
        reason: "Observe nonlinear period lengthening.",
        changes: { releaseAngle: 60 },
      },
      PENDULUM_SNAP
    );
    expect(action).not.toBeNull();
    expect(action?.patch.lab).toBe("pendulum");
    expect(action?.predictions.some((p) => p.label.includes("Small-angle"))).toBe(true);
  });

  it("validates spring stiffness change and regime transitions", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Add underdamped friction",
        reason: "Watch oscillations decay exponentially.",
        changes: { dampingCoefficient: 2 },
      },
      SPRING_SNAP
    );
    expect(action).not.toBeNull();
    expect(action?.patch.lab).toBe("spring");
    expect(action?.predictions[0]?.after).toBe("Underdamped");
  });

  it("detects stale actions when parameters change", () => {
    const action = validateAndBuildExperimentAction(
      {
        title: "Increase angle",
        reason: "Test",
        changes: { releaseAngle: 45 },
      },
      PENDULUM_SNAP
    );
    expect(action).not.toBeNull();
    if (!action) return;

    const sameKey = buildTutorSnapshotKey({ ...PENDULUM_SNAP, elapsedTime: 2.5 });
    expect(isExperimentActionStale(action, sameKey)).toBe(false);

    const changedKey = buildTutorSnapshotKey({
      ...PENDULUM_SNAP,
      parameters: { ...PENDULUM_SNAP.parameters, length: 2 },
    });
    expect(isExperimentActionStale(action, changedKey)).toBe(true);
  });
});
