import { CRITICAL_ZETA_TOLERANCE } from "./validation";
import type { DampingRegime, SpringParameters, SpringPredictions } from "./types";

export function classifyDampingRegime(dampingRatio: number, dampingCoefficient: number): DampingRegime {
  if (dampingCoefficient <= 0 || dampingRatio <= 1e-12) {
    return "undamped";
  }
  if (Math.abs(dampingRatio - 1) <= CRITICAL_ZETA_TOLERANCE) {
    return "critical";
  }
  return dampingRatio < 1 ? "underdamped" : "overdamped";
}

export function getDampingRegimeLabel(regime: DampingRegime): string {
  switch (regime) {
    case "undamped":
      return "Undamped";
    case "underdamped":
      return "Underdamped";
    case "critical":
      return "Critically Damped";
    case "overdamped":
      return "Overdamped";
  }
}

export function calculateCriticalDamping(mass: number, springConstant: number): number {
  return 2 * Math.sqrt(mass * springConstant);
}

export function dampingRatioToCoefficient(
  zeta: number,
  mass: number,
  springConstant: number
): number {
  return Math.max(0, zeta * calculateCriticalDamping(mass, springConstant));
}

export function calculateSpringPredictions(parameters: SpringParameters): SpringPredictions {
  const { mass: m, springConstant: k, initialDisplacement: x0, initialVelocity: v0, dampingCoefficient: c } =
    parameters;

  const naturalOmega = Math.sqrt(k / m);
  const naturalPeriod = (2 * Math.PI) / naturalOmega;
  const naturalFrequency = 1 / naturalPeriod;

  const criticalDamping = calculateCriticalDamping(m, k);
  const decayBeta = c / (2 * m);
  const dampingRatio = criticalDamping > 0 ? c / criticalDamping : 0;
  const regime = classifyDampingRegime(dampingRatio, c);

  const isStationary = Math.abs(x0) < 1e-12 && Math.abs(v0) < 1e-12;
  const initialEnergy = 0.5 * k * x0 * x0 + 0.5 * m * v0 * v0;
  const displacementBound = Math.sqrt(x0 * x0 + (m / k) * v0 * v0);
  const maxUndampedSpeed = naturalOmega * displacementBound;
  const maxUndampedAcceleration = naturalOmega * naturalOmega * displacementBound;

  let dampedOmega: number | null = null;
  let dampedPeriod: number | null = null;
  let dampedFrequency: number | null = null;

  if (regime === "undamped") {
    dampedOmega = naturalOmega;
    dampedPeriod = naturalPeriod;
    dampedFrequency = naturalFrequency;
  } else if (regime === "underdamped") {
    const rad = Math.max(0, naturalOmega * naturalOmega - decayBeta * decayBeta);
    dampedOmega = Math.sqrt(rad);
    dampedPeriod = dampedOmega > 0 ? (2 * Math.PI) / dampedOmega : null;
    dampedFrequency = dampedOmega > 0 ? dampedOmega / (2 * Math.PI) : null;
  }

  let observationWindow = 0;
  if (!isStationary) {
    if (regime === "undamped") {
      observationWindow = naturalPeriod * 5;
    } else if (regime === "underdamped") {
      const fivePeriods = dampedPeriod ? Math.min(dampedPeriod * 6, naturalPeriod * 8) : naturalPeriod * 5;
      const decayWin = decayBeta > 0 ? 5 / decayBeta : fivePeriods;
      observationWindow = Math.min(30, Math.max(naturalPeriod * 4, Math.min(fivePeriods, decayWin * 1.15)));
    } else if (regime === "critical") {
      observationWindow = Math.min(30, Math.max(naturalPeriod * 2.5, 6 / Math.max(decayBeta, 1e-6)));
    } else {
      // Overdamped: slow root determines relaxation timescale
      const disc = Math.sqrt(Math.max(0, decayBeta * decayBeta - naturalOmega * naturalOmega));
      const r1Abs = (naturalOmega * naturalOmega) / (decayBeta + disc);
      observationWindow = Math.min(30, Math.max(naturalPeriod * 3, 5 / Math.max(r1Abs, 1e-6)));
    }
  }

  return {
    isStationary,
    regime,
    regimeLabel: getDampingRegimeLabel(regime),
    naturalOmega,
    naturalFrequency,
    naturalPeriod,
    criticalDamping,
    decayBeta,
    dampingRatio,
    dampedOmega,
    dampedPeriod,
    dampedFrequency,
    displacementBound,
    maxUndampedSpeed,
    maxUndampedAcceleration,
    initialEnergy,
    observationWindow,
    decayTimeConstant: decayBeta > 1e-12 ? 1 / decayBeta : null,
  };
}
