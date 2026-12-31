import { degreesToRadians } from "../projectile";
import { angularAcceleration, buildPendulumState, calculatePendulumEnergy, calculatePendulumPredictions } from "./physics";
import { calculateSmallAnglePeriod } from "./period";
import { assertValidPendulumParameters } from "./validation";
import type {
  PendulumParameters,
  PendulumSample,
  PendulumState,
  PendulumTrajectory,
} from "./types";

/**
 * Performs a single fixed-step fourth-order Runge-Kutta (RK4) advance for:
 * dθ/dt = ω
 * dω/dt = -(g / L) sin(θ)
 */
function rk4Step(
  angleRad: number,
  omega: number,
  dt: number,
  length: number,
  gravity: number
): [number, number] {
  const k1Theta = omega;
  const k1Omega = angularAcceleration(angleRad, length, gravity);

  const th2 = angleRad + 0.5 * dt * k1Theta;
  const w2 = omega + 0.5 * dt * k1Omega;
  const k2Theta = w2;
  const k2Omega = angularAcceleration(th2, length, gravity);

  const th3 = angleRad + 0.5 * dt * k2Theta;
  const w3 = omega + 0.5 * dt * k2Omega;
  const k3Theta = w3;
  const k3Omega = angularAcceleration(th3, length, gravity);

  const th4 = angleRad + dt * k3Theta;
  const w4 = omega + dt * k3Omega;
  const k4Theta = w4;
  const k4Omega = angularAcceleration(th4, length, gravity);

  const nextTheta = angleRad + (dt / 6) * (k1Theta + 2 * k2Theta + 2 * k3Theta + k4Theta);
  const nextOmega = omega + (dt / 6) * (k1Omega + 2 * k2Omega + 2 * k3Omega + k4Omega);

  return [nextTheta, nextOmega];
}

/**
 * Generates a deterministic RK4-integrated trajectory for the ideal nonlinear
 * simple pendulum over the requested duration (defaults to 5 nonlinear cycles).
 *
 * Uses a fine fixed internal step relative to the characteristic period so
 * energy conservation holds well below 0.01% even at extreme valid g/L ratios.
 */
export function generatePendulumTrajectory(
  parameters: PendulumParameters,
  options?: {
    readonly duration?: number;
    readonly samplesPerCycle?: number;
  }
): PendulumTrajectory {
  assertValidPendulumParameters(parameters);

  const predictions = calculatePendulumPredictions(parameters);
  const duration =
    options?.duration !== undefined && Number.isFinite(options.duration) && options.duration >= 0
      ? options.duration
      : predictions.observationWindow;

  const theta0 = degreesToRadians(parameters.releaseAngle);
  const omega0 = parameters.initialAngularVelocity ?? 0;

  if (predictions.isStationary || duration <= 0) {
    return {
      parameters,
      predictions,
      duration: 0,
      timeStep: 0,
      sampleInterval: 0,
      samples: [{ time: 0, angleRad: theta0, angularVelocity: omega0 }],
      maxRelativeEnergyDriftPercent: 0,
    };
  }

  const tChar = calculateSmallAnglePeriod(parameters.length, parameters.gravity);
  const targetStep = Math.min(0.004, tChar / 400);
  const totalSteps = Math.max(100, Math.ceil(duration / targetStep));
  const dt = duration / totalSteps;

  const samplesPerCycle = Math.max(48, Math.min(240, options?.samplesPerCycle ?? 96));
  const approxCycles = Math.max(1, duration / predictions.nonlinearPeriod);
  const targetSamples = Math.min(2400, Math.max(120, Math.ceil(approxCycles * samplesPerCycle)));
  const stride = Math.max(1, Math.floor(totalSteps / targetSamples));

  const samples: PendulumSample[] = [{ time: 0, angleRad: theta0, angularVelocity: omega0 }];

  let theta = theta0;
  let omega = omega0;
  let maxDrift = 0;
  const e0 = predictions.initialEnergy;

  for (let i = 1; i <= totalSteps; i++) {
    [theta, omega] = rk4Step(theta, omega, dt, parameters.length, parameters.gravity);
    const t = i * dt;

    if (e0 > 1e-12) {
      const e = calculatePendulumEnergy(parameters, theta, omega).total;
      const driftPct = (Math.abs(e - e0) / e0) * 100;
      if (driftPct > maxDrift) maxDrift = driftPct;
    }

    if (i % stride === 0 || i === totalSteps) {
      samples.push({
        time: i === totalSteps ? duration : t,
        angleRad: theta,
        angularVelocity: omega,
      });
    }
  }

  return {
    parameters,
    predictions,
    duration,
    timeStep: dt,
    sampleInterval: duration / Math.max(1, samples.length - 1),
    samples,
    maxRelativeEnergyDriftPercent: maxDrift,
  };
}

/**
 * Evaluates the pendulum state at any arbitrary elapsed time t using
 * cubic Hermite interpolation on the precomputed RK4 trajectory.
 *
 * Uses both θ and ω = dθ/dt at the bracketing samples for C¹ accuracy.
 */
export function samplePendulumStateAtTime(
  trajectory: PendulumTrajectory,
  elapsedTime: number
): PendulumState {
  const { parameters, predictions, samples, duration } = trajectory;
  if (predictions.isStationary || samples.length <= 1 || duration <= 0) {
    const theta0 = degreesToRadians(parameters.releaseAngle);
    const omega0 = parameters.initialAngularVelocity ?? 0;
    return buildPendulumState(parameters, predictions, 0, theta0, omega0);
  }

  const clampedTime = Math.min(Math.max(Number.isFinite(elapsedTime) ? elapsedTime : 0, 0), duration);

  // Binary search for bracketing segment
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].time <= clampedTime) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const s0 = samples[lo];
  const s1 = samples[hi];
  const h = s1.time - s0.time;

  if (h <= 1e-12) {
    return buildPendulumState(parameters, predictions, clampedTime, s0.angleRad, s0.angularVelocity);
  }

  const u = (clampedTime - s0.time) / h;
  const u2 = u * u;
  const u3 = u2 * u;

  // Cubic Hermite basis functions
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  const angleRad =
    h00 * s0.angleRad +
    h10 * h * s0.angularVelocity +
    h01 * s1.angleRad +
    h11 * h * s1.angularVelocity;

  // Derivative of cubic Hermite with respect to t gives ω(t)
  const dh00 = (6 * u2 - 6 * u) / h;
  const dh10 = 3 * u2 - 4 * u + 1;
  const dh01 = (-6 * u2 + 6 * u) / h;
  const dh11 = 3 * u2 - 2 * u;

  const angularVelocity =
    dh00 * s0.angleRad +
    dh10 * s0.angularVelocity +
    dh01 * s1.angleRad +
    dh11 * s1.angularVelocity;

  return buildPendulumState(parameters, predictions, clampedTime, angleRad, angularVelocity);
}
