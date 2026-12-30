import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  calculateProjectileState,
  calculateProjectileSummary,
} from "@/lib/physics";
import {
  INITIAL_PROJECTILE_LAB_STATE,
  LAUNCH_VECTOR_DISPLAY,
  calculateEnergyDistribution,
  doesTrajectoryExceedViewport,
  formatScientific,
  projectileLabReducer,
  vectorHandleToParams,
  velocityToVectorLength,
} from "@/lib/lab/projectile-lab";
import { advanceSimulationTime } from "@/hooks/useSimulationClock";
import { calculateProjectileViewport } from "@/lib/visualization/coordinates";

describe("Group A — Simulation lifecycle state machine", () => {
  const tof = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS).timeOfFlight;
  const apex = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS).timeToApex;

  it("transitions ready -> running -> paused -> running -> completed -> relaunched", () => {
    const running = projectileLabReducer(INITIAL_PROJECTILE_LAB_STATE, {
      type: "LAUNCH",
      timeOfFlight: tof,
    });
    expect(running.status).toBe("running");
    expect(running.elapsedTime).toBe(0);

    const ticked = projectileLabReducer(running, {
      type: "TICK",
      time: 1.2,
      timeOfFlight: tof,
    });
    expect(ticked.status).toBe("running");
    expect(ticked.elapsedTime).toBe(1.2);

    const paused = projectileLabReducer(ticked, { type: "PAUSE" });
    expect(paused.status).toBe("paused");
    expect(paused.elapsedTime).toBe(1.2);

    const resumed = projectileLabReducer(paused, { type: "RESUME", timeOfFlight: tof });
    expect(resumed.status).toBe("running");
    expect(resumed.elapsedTime).toBe(1.2);

    const completed = projectileLabReducer(resumed, {
      type: "TICK",
      time: tof + 0.5,
      timeOfFlight: tof,
    });
    expect(completed.status).toBe("completed");
    expect(completed.elapsedTime).toBe(tof);

    const relaunched = projectileLabReducer(completed, {
      type: "RELAUNCH",
      timeOfFlight: tof,
    });
    expect(relaunched.status).toBe("running");
    expect(relaunched.elapsedTime).toBe(0);
  });

  it("resets playback on parameter change, environment change, and explicit reset", () => {
    const midFlight = {
      ...INITIAL_PROJECTILE_LAB_STATE,
      status: "paused" as const,
      elapsedTime: apex,
    };

    const afterParam = projectileLabReducer(midFlight, {
      type: "SET_PARAMETER",
      field: "initialVelocity",
      value: 30,
    });
    expect(afterParam.status).toBe("ready");
    expect(afterParam.elapsedTime).toBe(0);
    expect(afterParam.parameters.initialVelocity).toBe(30);

    const afterEnv = projectileLabReducer(midFlight, {
      type: "SET_ENVIRONMENT",
      environment: "mars",
    });
    expect(afterEnv.status).toBe("ready");
    expect(afterEnv.elapsedTime).toBe(0);
    expect(afterEnv.parameters.gravity).toBe(GRAVITY_PRESETS.mars.gravity);

    const afterReset = projectileLabReducer(afterEnv, { type: "RESET_PARAMETERS" });
    expect(afterReset.parameters).toEqual(DEFAULT_PROJECTILE_PARAMETERS);
    expect(afterReset.environment).toBe("earth");
    expect(afterReset.status).toBe("ready");
  });

  it("handles zero-duration flights without entering running state", () => {
    const launched = projectileLabReducer(INITIAL_PROJECTILE_LAB_STATE, {
      type: "LAUNCH",
      timeOfFlight: 0,
    });
    expect(launched.status).toBe("completed");
    expect(launched.elapsedTime).toBe(0);
  });
});

describe("Group B — Playback timing math", () => {
  it("advances elapsed time accurately at 0.5x, 1x, and 2x speed", () => {
    expect(advanceSimulationTime(0, 0.5, 1, 10)).toBeCloseTo(0.5, 10);
    expect(advanceSimulationTime(1, 0.5, 0.5, 10)).toBeCloseTo(1.25, 10);
    expect(advanceSimulationTime(1, 0.5, 2, 10)).toBeCloseTo(2.0, 10);
  });

  it("clamps at impact and handles speed changes without time jumps", () => {
    expect(advanceSimulationTime(2.5, 1, 4, 2.88)).toBe(2.88);
    expect(advanceSimulationTime(0, 1, 2, 0)).toBe(0);

    const paused = projectileLabReducer(
      { ...INITIAL_PROJECTILE_LAB_STATE, status: "paused", elapsedTime: 1.4 },
      { type: "SET_SPEED", speed: 2 }
    );
    expect(paused.playbackSpeed).toBe(2);
    expect(paused.elapsedTime).toBe(1.4);
  });
});

describe("Group C — Environment selection", () => {
  it("updates gravity while preserving velocity, angle, height, and mass", () => {
    const base = {
      ...INITIAL_PROJECTILE_LAB_STATE,
      parameters: {
        initialVelocity: 25,
        launchAngle: 35,
        initialHeight: 12,
        gravity: 9.81,
        mass: 3,
      },
    };

    for (const preset of ["earth", "moon", "mars", "jupiter"] as const) {
      const next = projectileLabReducer(base, {
        type: "SET_ENVIRONMENT",
        environment: preset,
      });
      expect(next.environment).toBe(preset);
      expect(next.parameters.gravity).toBe(GRAVITY_PRESETS[preset].gravity);
      expect(next.parameters.initialVelocity).toBe(25);
      expect(next.parameters.launchAngle).toBe(35);
      expect(next.parameters.initialHeight).toBe(12);
      expect(next.parameters.mass).toBe(3);
    }

    const custom = projectileLabReducer(base, {
      type: "SET_PARAMETER",
      field: "gravity",
      value: 12.5,
    });
    expect(custom.environment).toBe("custom");
    expect(custom.parameters.gravity).toBe(12.5);
  });
});

describe("Group D — Energy distribution", () => {
  it("computes accurate Earth default launch, apex, and impact energy splits", () => {
    const summary = calculateProjectileSummary(DEFAULT_PROJECTILE_PARAMETERS);
    const launch = calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, 0);
    const apex = calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, summary.timeToApex);
    const impact = calculateProjectileState(DEFAULT_PROJECTILE_PARAMETERS, summary.timeOfFlight);

    const distLaunch = calculateEnergyDistribution(launch.energy, summary.initialMechanicalEnergy);
    expect(distLaunch.kineticPercent).toBeCloseTo(100, 6);
    expect(distLaunch.potentialPercent).toBeCloseTo(0, 6);

    const distApex = calculateEnergyDistribution(apex.energy, summary.initialMechanicalEnergy);
    expect(distApex.kineticPercent).toBeCloseTo(50, 6);
    expect(distApex.potentialPercent).toBeCloseTo(50, 6);
    expect(distApex.kineticPercent + distApex.potentialPercent).toBeCloseTo(100, 6);

    const distImpact = calculateEnergyDistribution(impact.energy, summary.initialMechanicalEnergy);
    expect(distImpact.kineticPercent).toBeCloseTo(100, 6);
    expect(distImpact.potentialPercent).toBeCloseTo(0, 6);
  });

  it("handles zero-energy state without dividing by zero", () => {
    const dist = calculateEnergyDistribution({ kinetic: 0, potential: 0, total: 0 }, 0);
    expect(dist.kineticPercent).toBe(0);
    expect(dist.potentialPercent).toBe(0);
    expect(Number.isFinite(dist.kineticRatio)).toBe(true);
    expect(formatScientific(-0)).toBe("0.00");
  });
});

describe("Group E — Launch vector handle calculations", () => {
  it("maps pointer displacement accurately and clamps to supported bounds", () => {
    const len = velocityToVectorLength(40);
    expect(len).toBeGreaterThan(LAUNCH_VECTOR_DISPLAY.minPx);
    expect(len).toBeLessThan(LAUNCH_VECTOR_DISPLAY.maxPx);

    const mapped = vectorHandleToParams(len * Math.SQRT1_2, -len * Math.SQRT1_2);
    expect(mapped.launchAngle).toBe(45);
    expect(mapped.initialVelocity).toBeCloseTo(40, 1);

    const zero = vectorHandleToParams(0, 0);
    expect(zero.initialVelocity).toBe(0);
    expect(zero.launchAngle).toBe(0);

    // High-velocity preservation (150 m/s numeric input dragged near full handle length)
    const highLen = LAUNCH_VECTOR_DISPLAY.maxPx;
    const preserved = vectorHandleToParams(highLen * Math.SQRT1_2, -highLen * Math.SQRT1_2, 150);
    expect(preserved.initialVelocity).toBeCloseTo(150, 1);
    expect(preserved.launchAngle).toBe(45);
  });
});

describe("Group F — Fixed vs auto-fit viewport detection", () => {
  it("detects when a Moon trajectory exceeds a locked Earth viewport", () => {
    const earthParams = DEFAULT_PROJECTILE_PARAMETERS;
    const earthSummary = calculateProjectileSummary(earthParams);
    const earthViewport = calculateProjectileViewport(earthParams, earthSummary, {
      width: 760,
      height: 370,
      padding: { top: 34, right: 30, bottom: 44, left: 54 },
    });

    expect(doesTrajectoryExceedViewport(earthParams, earthSummary, earthViewport)).toBe(false);

    const moonParams = { ...earthParams, gravity: GRAVITY_PRESETS.moon.gravity };
    const moonSummary = calculateProjectileSummary(moonParams);
    expect(doesTrajectoryExceedViewport(moonParams, moonSummary, earthViewport)).toBe(true);
  });
});
