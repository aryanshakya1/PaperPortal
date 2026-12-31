import { calculateSpringPredictions } from "./physics";
import type { SpringParameters, SpringPredictions, SpringState } from "./types";

/**
 * Evaluates the exact closed-form analytical solution of:
 *   m x'' + c x' + k x = 0
 * at any arbitrary elapsed physical time `t >= 0`.
 *
 * Numerically stable across undamped, underdamped, near-critical,
 * critically damped, and heavily overdamped regimes.
 */
export function evaluateSpringState(
  parameters: SpringParameters,
  elapsedTime: number,
  precomputed?: SpringPredictions
): SpringState {
  const { mass: m, springConstant: k, initialDisplacement: x0, initialVelocity: v0, dampingCoefficient: c } =
    parameters;
  const pred = precomputed ?? calculateSpringPredictions(parameters);
  const t = Number.isFinite(elapsedTime) && elapsedTime > 0 ? elapsedTime : 0;

  let x = 0;
  let v = 0;
  let envelope: number | null = null;
  let completedCycles = 0;

  if (!pred.isStationary) {
    const w0 = pred.naturalOmega;
    const beta = pred.decayBeta;

    if (pred.regime === "undamped") {
      const cosWt = Math.cos(w0 * t);
      const sinWt = Math.sin(w0 * t);
      x = x0 * cosWt + (v0 / w0) * sinWt;
      v = -x0 * w0 * sinWt + v0 * cosWt;
      envelope = pred.displacementBound;
      completedCycles = pred.naturalPeriod > 0 ? Math.floor((t + 1e-9) / pred.naturalPeriod) : 0;
    } else if (pred.regime === "underdamped" && pred.dampedOmega !== null && pred.dampedOmega > 0) {
      const wd = pred.dampedOmega;
      const A = x0;
      const B = (v0 + beta * x0) / wd;
      const expFactor = Math.exp(-beta * t);
      const cosWt = Math.cos(wd * t);
      const sinWt = Math.sin(wd * t);
      const inner = A * cosWt + B * sinWt;
      x = expFactor * inner;
      v = expFactor * (-beta * inner - A * wd * sinWt + B * wd * cosWt);
      envelope = Math.hypot(A, B) * expFactor;
      completedCycles =
        pred.dampedPeriod !== null && pred.dampedPeriod > 0
          ? Math.floor((t + 1e-9) / pred.dampedPeriod)
          : 0;
    } else if (pred.regime === "critical") {
      const B = v0 + beta * x0;
      const expFactor = Math.exp(-beta * t);
      x = (x0 + B * t) * expFactor;
      v = (v0 - beta * B * t) * expFactor;
      envelope = null;
      completedCycles = 0;
    } else {
      // Overdamped: use cancellation-free slow root r1 = -ω₀² / (β + √(β² - ω₀²))
      const disc = Math.sqrt(Math.max(0, beta * beta - w0 * w0));
      const r1 = -(w0 * w0) / (beta + disc);
      const r2 = -beta - disc;
      const denom = r1 - r2; // always strictly positive (2 * disc)
      const C1 = (v0 - r2 * x0) / denom;
      const C2 = (r1 * x0 - v0) / denom;
      const e1 = Math.exp(r1 * t);
      const e2 = Math.exp(r2 * t);
      x = C1 * e1 + C2 * e2;
      v = r1 * C1 * e1 + r2 * C2 * e2;
      envelope = null;
      completedCycles = 0;
    }
  }

  const springForce = x === 0 ? 0 : -k * x;
  const dampingForce = v === 0 || c === 0 ? 0 : -c * v;
  const netForce = springForce + dampingForce === 0 ? 0 : springForce + dampingForce;
  const acceleration = netForce === 0 ? 0 : netForce / m;

  const kinetic = 0.5 * m * v * v;
  const potential = 0.5 * k * x * x;
  const mechanical = kinetic + potential;
  const rawDissipated = pred.initialEnergy - mechanical;
  // Clamp only tiny floating-point residuals near zero (never conceal real errors)
  const dissipated = rawDissipated < 0 && Math.abs(rawDissipated) < 1e-10 ? 0 : Math.max(0, rawDissipated);
  const dissipatedPower = c * v * v;

  return {
    time: t,
    displacement: x,
    velocity: v,
    acceleration,
    speed: Math.abs(v),
    springForce,
    dampingForce,
    netForce,
    energy: {
      kinetic,
      potential,
      mechanical,
      dissipated,
      initial: pred.initialEnergy,
      dissipatedPower,
    },
    completedCycles,
    envelope,
  };
}
