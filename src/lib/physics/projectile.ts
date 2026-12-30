import type { ProjectileParameters, ProjectileState, ProjectileSummary } from "./types";
import { assertFiniteTime, assertValidProjectileParameters } from "./validation";

const ZERO_SPEED_EPSILON = 1e-12;

/**
 * Converts an angle from degrees to radians.
 */
export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Converts an angle from radians to degrees.
 */
export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function getExactTrigComponents(angleDeg: number): { cos: number; sin: number } {
  if (angleDeg === 0) return { cos: 1, sin: 0 };
  if (angleDeg === 90) return { cos: 0, sin: 1 };
  const theta = degreesToRadians(angleDeg);
  return { cos: Math.cos(theta), sin: Math.sin(theta) };
}

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function computeDirectionDegrees(vx: number, vy: number, speed: number): number | null {
  if (speed <= ZERO_SPEED_EPSILON) return null;
  return normalizeZero(radiansToDegrees(Math.atan2(vy, vx)));
}

/**
 * Internal unchecked summary computation used once inputs have been validated.
 */
export function computeProjectileSummaryUnvalidated(
  parameters: ProjectileParameters
): ProjectileSummary {
  const { initialVelocity, launchAngle, initialHeight, gravity, mass } = parameters;
  const { cos, sin } = getExactTrigComponents(launchAngle);

  const initialVelocityX = normalizeZero(initialVelocity * cos);
  const initialVelocityY = normalizeZero(initialVelocity * sin);

  const discriminant = initialVelocityY * initialVelocityY + 2 * gravity * initialHeight;
  const timeOfFlight = normalizeZero((initialVelocityY + Math.sqrt(Math.max(0, discriminant))) / gravity);
  const timeToApex = normalizeZero(Math.max(0, initialVelocityY / gravity));

  const maximumHeight = normalizeZero(
    initialHeight + (initialVelocityY * initialVelocityY) / (2 * gravity)
  );
  const apexX = normalizeZero(initialVelocityX * timeToApex);
  const horizontalRange = normalizeZero(initialVelocityX * timeOfFlight);

  const impactVx = initialVelocityX;
  const impactVy = normalizeZero(initialVelocityY - gravity * timeOfFlight);
  const impactSpeed = Math.hypot(impactVx, impactVy);
  const impactAngleDegrees = computeDirectionDegrees(impactVx, impactVy, impactSpeed);

  const initialMechanicalEnergy =
    0.5 * mass * initialVelocity * initialVelocity + mass * gravity * initialHeight;

  return {
    initialVelocityX,
    initialVelocityY,
    timeOfFlight,
    timeToApex,
    maximumHeight,
    horizontalRange,
    apex: {
      x: apexX,
      y: maximumHeight,
    },
    impactVelocity: {
      x: impactVx,
      y: impactVy,
    },
    impactSpeed,
    impactAngleDegrees,
    initialMechanicalEnergy,
  };
}

/**
 * Calculates analytical summary metrics for a complete idealized 2D projectile flight.
 * Throws a `RangeError` if parameters fail runtime validation.
 */
export function calculateProjectileSummary(
  parameters: ProjectileParameters
): ProjectileSummary {
  const valid = assertValidProjectileParameters(parameters);
  return computeProjectileSummaryUnvalidated(valid);
}

/**
 * Internal unchecked state computation for a validated configuration and summary.
 * Clamps `time` to `[0, summary.timeOfFlight]`.
 */
export function computeProjectileStateUnvalidated(
  parameters: ProjectileParameters,
  summary: ProjectileSummary,
  time: number
): ProjectileState {
  const { initialHeight, gravity, mass } = parameters;
  const { initialVelocityX, initialVelocityY, timeOfFlight, horizontalRange } = summary;

  const clampedTime = Math.min(Math.max(time, 0), timeOfFlight);
  const isAtImpact = timeOfFlight > 0 && clampedTime >= timeOfFlight;

  let x: number;
  let y: number;

  if (clampedTime === 0) {
    x = 0;
    y = initialHeight;
  } else if (isAtImpact) {
    x = horizontalRange;
    y = 0;
  } else {
    x = normalizeZero(initialVelocityX * clampedTime);
    const rawY = initialHeight + initialVelocityY * clampedTime - 0.5 * gravity * clampedTime * clampedTime;
    // Guard against tiny negative floating-point residue right at the ground boundary.
    y = rawY < 0 ? 0 : normalizeZero(rawY);
  }

  const vx = initialVelocityX;
  const vy = normalizeZero(initialVelocityY - gravity * clampedTime);
  const speed = Math.hypot(vx, vy);
  const directionDegrees = computeDirectionDegrees(vx, vy, speed);

  const kinetic = 0.5 * mass * speed * speed;
  const potential = mass * gravity * y;
  const total = kinetic + potential;

  return {
    time: normalizeZero(clampedTime),
    position: { x, y },
    velocity: { x: vx, y: vy },
    acceleration: { x: 0, y: -gravity },
    speed,
    directionDegrees,
    energy: {
      kinetic,
      potential,
      total,
    },
  };
}

/**
 * Calculates the analytical kinematic and energy state at a given elapsed time.
 *
 * Finite times outside `[0, timeOfFlight]` are clamped to the launch or
 * pre-collision impact snapshot. Non-finite times and invalid parameters throw
 * a `RangeError`.
 */
export function calculateProjectileState(
  parameters: ProjectileParameters,
  time: number
): ProjectileState {
  const valid = assertValidProjectileParameters(parameters);
  const validTime = assertFiniteTime(time);
  const summary = computeProjectileSummaryUnvalidated(valid);
  return computeProjectileStateUnvalidated(valid, summary, validTime);
}
