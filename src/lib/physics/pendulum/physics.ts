import { degreesToRadians, radiansToDegrees } from "../projectile";
import { OBSERVATION_CYCLES } from "./validation";
import {
  calculateNonlinearPeriod,
  calculateSmallAngleErrorPercent,
  calculateSmallAnglePeriod,
} from "./period";
import type {
  PendulumEnergy,
  PendulumParameters,
  PendulumPredictions,
  PendulumState,
} from "./types";

/**
 * Angular acceleration of the ideal nonlinear simple pendulum:
 * α = -(g / L) sin(θ)
 */
export function angularAcceleration(
  angleRad: number,
  length: number,
  gravity: number
): number {
  return -(gravity / length) * Math.sin(angleRad);
}

/**
 * Computes kinetic, potential (y = 0 at lowest point), and total mechanical energy.
 */
export function calculatePendulumEnergy(
  parameters: PendulumParameters,
  angleRad: number,
  angularVelocity: number
): PendulumEnergy {
  const { length, mass, gravity } = parameters;
  const v = length * angularVelocity;
  const kinetic = 0.5 * mass * v * v;
  const potential = mass * gravity * length * (1 - Math.cos(angleRad));
  return {
    kinetic,
    potential,
    total: kinetic + potential,
  };
}

/**
 * Computes analytical predictions for a simple pendulum released from rest.
 */
export function calculatePendulumPredictions(
  parameters: PendulumParameters
): PendulumPredictions {
  const { length, releaseAngle, mass, gravity } = parameters;
  const omega0 = parameters.initialAngularVelocity ?? 0;
  const theta0 = degreesToRadians(releaseAngle);
  const isStationary = Math.abs(theta0) < 1e-10 && Math.abs(omega0) < 1e-10;

  const smallAnglePeriod = calculateSmallAnglePeriod(length, gravity);
  const nonlinearPeriod = isStationary
    ? smallAnglePeriod
    : calculateNonlinearPeriod(length, gravity, releaseAngle);

  const frequency = nonlinearPeriod > 0 ? 1 / nonlinearPeriod : 0;
  const smallAngleFrequency = smallAnglePeriod > 0 ? 1 / smallAnglePeriod : 0;
  const approximationErrorPercent = isStationary
    ? 0
    : calculateSmallAngleErrorPercent(nonlinearPeriod, smallAnglePeriod);

  const maxHeight = length * (1 - Math.cos(theta0));
  const initialEnergy = mass * gravity * maxHeight + 0.5 * mass * (length * omega0) ** 2;
  const maxSpeed = isStationary ? 0 : Math.sqrt(Math.max(0, (2 * initialEnergy) / mass));

  const initialAngularAcceleration = angularAcceleration(theta0, length, gravity);
  const initialTension = mass * (gravity * Math.cos(theta0) + length * omega0 * omega0);
  const maxTension = mass * (gravity + maxSpeed * maxSpeed / length);

  const observationWindow = isStationary ? 0 : nonlinearPeriod * OBSERVATION_CYCLES;
  const firstLowestPointTime = isStationary ? 0 : nonlinearPeriod / 4;

  return {
    isStationary,
    nonlinearPeriod,
    smallAnglePeriod,
    frequency,
    smallAngleFrequency,
    approximationErrorPercent,
    maxHeight,
    maxSpeed,
    initialEnergy,
    initialAngularAcceleration,
    initialTension,
    maxTension,
    observationWindow,
    firstLowestPointTime,
  };
}

/**
 * Builds a complete physical PendulumState from (t, θ, ω).
 */
export function buildPendulumState(
  parameters: PendulumParameters,
  predictions: PendulumPredictions,
  time: number,
  angleRad: number,
  angularVelocity: number
): PendulumState {
  const { length, mass, gravity, releaseAngle } = parameters;
  const safeTime = Number.isFinite(time) && time > 0 ? time : 0;
  const theta0 = degreesToRadians(releaseAngle);

  const alpha = angularAcceleration(angleRad, length, gravity);
  const tangentialVelocity = length * angularVelocity;
  const speed = Math.abs(tangentialVelocity);
  const tangentialAcceleration = -gravity * Math.sin(angleRad);
  const radialAcceleration = length * angularVelocity * angularVelocity;
  const tension = mass * (gravity * Math.cos(angleRad) + radialAcceleration);
  const restoringForce = -mass * gravity * Math.sin(angleRad);
  const heightAboveLowest = length * (1 - Math.cos(angleRad));
  const energy = calculatePendulumEnergy(parameters, angleRad, angularVelocity);

  const omegaSmall = Math.sqrt(gravity / length);
  const smallAngleRad = theta0 * Math.cos(omegaSmall * safeTime);

  const completedCycles =
    predictions.isStationary || predictions.nonlinearPeriod <= 0
      ? 0
      : Math.floor((safeTime + 1e-9) / predictions.nonlinearPeriod);

  return {
    time: safeTime,
    angleRad,
    angleDeg: radiansToDegrees(angleRad),
    angularVelocity,
    angularAcceleration: alpha,
    tangentialVelocity,
    speed,
    tangentialAcceleration,
    radialAcceleration,
    tension,
    restoringForce,
    heightAboveLowest,
    energy,
    smallAngleRad,
    smallAngleDeg: radiansToDegrees(smallAngleRad),
    completedCycles,
  };
}
