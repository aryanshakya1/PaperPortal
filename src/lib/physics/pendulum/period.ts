import { degreesToRadians } from "../projectile";

/**
 * Computes the complete elliptic integral of the first kind K(k)
 * using the arithmetic-geometric mean (AGM).
 *
 * K(k) = π / (2 · AGM(1, √(1 - k²)))
 *
 * Converges quadratically for all 0 <= k < 1.
 */
export function completeEllipticIntegralK(k: number): number {
  const absK = Math.abs(k);
  if (!Number.isFinite(absK) || absK >= 1) {
    return Number.POSITIVE_INFINITY;
  }
  if (absK < 1e-12) {
    return Math.PI / 2;
  }

  let a = 1;
  let b = Math.sqrt(Math.max(0, 1 - absK * absK));

  for (let i = 0; i < 40; i++) {
    const nextA = 0.5 * (a + b);
    const nextB = Math.sqrt(a * b);
    if (Math.abs(nextA - nextB) <= 1e-14 * nextA) {
      return Math.PI / (2 * nextA);
    }
    a = nextA;
    b = nextB;
  }

  return Math.PI / (2 * a);
}

/**
 * Small-angle approximate period: T_small = 2π √(L / g) (seconds).
 */
export function calculateSmallAnglePeriod(length: number, gravity: number): number {
  return 2 * Math.PI * Math.sqrt(length / gravity);
}

/**
 * Exact nonlinear simple pendulum period for release from rest at angle θ₀ (degrees):
 * T_nonlin = 4 √(L / g) K(sin(|θ₀| / 2))
 */
export function calculateNonlinearPeriod(
  length: number,
  gravity: number,
  releaseAngleDeg: number
): number {
  const theta0 = Math.abs(degreesToRadians(releaseAngleDeg));
  if (theta0 < 1e-10) {
    return calculateSmallAnglePeriod(length, gravity);
  }
  const k = Math.sin(theta0 / 2);
  return 4 * Math.sqrt(length / gravity) * completeEllipticIntegralK(k);
}

/**
 * Relative percentage error of the small-angle approximation relative to the
 * exact nonlinear period: |T_nonlin - T_small| / T_nonlin × 100%.
 */
export function calculateSmallAngleErrorPercent(
  nonlinearPeriod: number,
  smallAnglePeriod: number
): number {
  if (!Number.isFinite(nonlinearPeriod) || nonlinearPeriod <= 0) {
    return 0;
  }
  return (Math.abs(nonlinearPeriod - smallAnglePeriod) / nonlinearPeriod) * 100;
}
