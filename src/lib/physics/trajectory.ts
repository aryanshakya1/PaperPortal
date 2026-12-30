import { TRAJECTORY_LIMITS } from "./constants";
import {
  computeProjectileStateUnvalidated,
  computeProjectileSummaryUnvalidated,
} from "./projectile";
import type { ProjectileParameters, ProjectileState } from "./types";
import {
  assertFiniteTime,
  assertValidProjectileParameters,
  assertValidSampleCount,
} from "./validation";

export interface SampleTrajectoryOptions {
  /**
   * Optional upper time bound (s) for sampling partial motion trails.
   * Clamped to `[0, timeOfFlight]`.
   */
  readonly maxTime?: number;
}

/**
 * Deterministically samples a projectile trajectory using index-based elapsed
 * times to avoid floating-point drift accumulation.
 *
 * - For non-degenerate flights (`timeOfFlight > 0`), returns exactly `sampleCount`
 *   chronological states including launch (`t = 0`) and final endpoint (`endTime`).
 * - For zero-duration flights (`timeOfFlight === 0`), returns a single initial
 *   state `[stateAtT0]`.
 *
 * Throws a `RangeError` for invalid parameters, sample counts, or non-finite `maxTime`.
 */
export function sampleProjectileTrajectory(
  parameters: ProjectileParameters,
  sampleCount: number = TRAJECTORY_LIMITS.defaultSamples,
  options?: SampleTrajectoryOptions
): ProjectileState[] {
  const validParams = assertValidProjectileParameters(parameters);
  const validCount = assertValidSampleCount(sampleCount);
  const summary = computeProjectileSummaryUnvalidated(validParams);

  if (options?.maxTime !== undefined) {
    assertFiniteTime(options.maxTime);
  }

  const endTime =
    options?.maxTime === undefined
      ? summary.timeOfFlight
      : Math.min(Math.max(options.maxTime, 0), summary.timeOfFlight);

  if (summary.timeOfFlight === 0 || endTime === 0) {
    return [computeProjectileStateUnvalidated(validParams, summary, 0)];
  }

  const states: ProjectileState[] = [];
  const lastIndex = validCount - 1;

  for (let i = 0; i < validCount; i++) {
    const time = i === lastIndex ? endTime : (endTime * i) / lastIndex;
    states.push(computeProjectileStateUnvalidated(validParams, summary, time));
  }

  return states;
}
