import {
  GRAVITY_PRESETS,
  calculateProjectileSummary,
  validateProjectileParameters,
  type GravityPresetId,
  type ProjectileParameters,
} from "@/lib/physics";
import {
  calculatePendulumPredictions,
  validatePendulumParameters,
  type PendulumParameters,
} from "@/lib/physics/pendulum";
import {
  calculateSpringPredictions,
  validateSpringParameters,
  type SpringParameters,
} from "@/lib/physics/spring";
import { buildTutorSnapshotKey } from "./context";
import type {
  ExperimentChangeRow,
  ExperimentPredictionRow,
  RawExperimentProposal,
  TutorContextSnapshot,
  ValidatedExperimentAction,
} from "./types";

function fmtNum(value: number, decimals: number = 2, unit: string = ""): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Number(safe.toFixed(decimals));
  const clean = Object.is(rounded, -0) ? 0 : rounded;
  return unit ? `${clean.toFixed(decimals)} ${unit}` : clean.toFixed(decimals);
}

function getPresetGravity(presetId: GravityPresetId): number | undefined {
  return GRAVITY_PRESETS[presetId]?.gravity;
}

function approxEqual(a: number, b: number, epsilon: number = 1e-4): boolean {
  return Math.abs(a - b) <= epsilon;
}

/**
 * Strictly validates an AI-suggested experiment against the current laboratory's
 * physics engine bounds and computes deterministic before/after predictions.
 * Returns `null` if the proposal is invalid, irrelevant, or makes no real change.
 */
export function validateAndBuildExperimentAction(
  proposal: RawExperimentProposal | null | undefined,
  snapshot: TutorContextSnapshot,
  actionId: string = "exp-1"
): ValidatedExperimentAction | null {
  if (!proposal || !proposal.changes) return null;

  const sourceStateKey = buildTutorSnapshotKey(snapshot);

  if (snapshot.lab === "projectile") {
    return buildProjectileAction(proposal, snapshot, actionId, sourceStateKey);
  }
  if (snapshot.lab === "pendulum") {
    return buildPendulumAction(proposal, snapshot, actionId, sourceStateKey);
  }
  return buildSpringAction(proposal, snapshot, actionId, sourceStateKey);
}

function buildProjectileAction(
  proposal: RawExperimentProposal,
  snapshot: Extract<TutorContextSnapshot, { lab: "projectile" }>,
  actionId: string,
  sourceStateKey: string
): ValidatedExperimentAction | null {
  const c = proposal.changes;
  const current = snapshot.parameters;

  let nextGravity = c.gravity ?? current.gravity;
  let nextEnvironment: GravityPresetId | undefined;
  if (c.environmentPreset) {
    const presetGravity = getPresetGravity(c.environmentPreset);
    if (presetGravity !== undefined) {
      nextGravity = presetGravity;
      nextEnvironment = c.environmentPreset;
    }
  }

  const candidate: ProjectileParameters = {
    initialVelocity: c.initialVelocity ?? current.initialVelocity,
    launchAngle: c.launchAngle ?? current.launchAngle,
    initialHeight: c.initialHeight ?? current.initialHeight,
    gravity: nextGravity,
    mass: c.mass ?? current.mass,
  };

  const validation = validateProjectileParameters(candidate);
  if (!validation.success) return null;
  const next = validation.data;

  const changes: ExperimentChangeRow[] = [];
  if (!approxEqual(current.initialVelocity, next.initialVelocity)) {
    changes.push({
      key: "initialVelocity",
      label: "Initial velocity",
      before: fmtNum(current.initialVelocity, 1, "m/s"),
      after: fmtNum(next.initialVelocity, 1, "m/s"),
    });
  }
  if (!approxEqual(current.launchAngle, next.launchAngle)) {
    changes.push({
      key: "launchAngle",
      label: "Launch angle",
      before: fmtNum(current.launchAngle, 1, "°"),
      after: fmtNum(next.launchAngle, 1, "°"),
    });
  }
  if (!approxEqual(current.initialHeight, next.initialHeight)) {
    changes.push({
      key: "initialHeight",
      label: "Initial height",
      before: fmtNum(current.initialHeight, 1, "m"),
      after: fmtNum(next.initialHeight, 1, "m"),
    });
  }
  if (!approxEqual(current.gravity, next.gravity)) {
    changes.push({
      key: "gravity",
      label: nextEnvironment ? `Gravity (${nextEnvironment})` : "Gravity",
      before: fmtNum(current.gravity, 2, "m/s²"),
      after: fmtNum(next.gravity, 2, "m/s²"),
    });
  }
  if (!approxEqual(current.mass, next.mass)) {
    changes.push({
      key: "mass",
      label: "Mass",
      before: fmtNum(current.mass, 2, "kg"),
      after: fmtNum(next.mass, 2, "kg"),
    });
  }

  if (changes.length === 0) return null;

  const beforeSummary = calculateProjectileSummary(current);
  const afterSummary = calculateProjectileSummary(next);

  const predictions: ExperimentPredictionRow[] = [
    {
      label: "Range",
      before: fmtNum(beforeSummary.horizontalRange, 2, "m"),
      after: fmtNum(afterSummary.horizontalRange, 2, "m"),
    },
    {
      label: "Max height",
      before: fmtNum(beforeSummary.maximumHeight, 2, "m"),
      after: fmtNum(afterSummary.maximumHeight, 2, "m"),
    },
    {
      label: "Flight time",
      before: fmtNum(beforeSummary.timeOfFlight, 2, "s"),
      after: fmtNum(afterSummary.timeOfFlight, 2, "s"),
    },
  ];

  return {
    id: actionId,
    title: proposal.title.trim(),
    reason: proposal.reason.trim(),
    changes,
    predictions,
    patch: {
      lab: "projectile",
      nextParameters: next,
      nextEnvironment,
    },
    sourceStateKey,
  };
}

function buildPendulumAction(
  proposal: RawExperimentProposal,
  snapshot: Extract<TutorContextSnapshot, { lab: "pendulum" }>,
  actionId: string,
  sourceStateKey: string
): ValidatedExperimentAction | null {
  const c = proposal.changes;
  const current = snapshot.parameters;

  let nextGravity = c.gravity ?? current.gravity;
  let nextEnvironment: GravityPresetId | undefined;
  if (c.environmentPreset) {
    const presetGravity = getPresetGravity(c.environmentPreset);
    if (presetGravity !== undefined) {
      nextGravity = presetGravity;
      nextEnvironment = c.environmentPreset;
    }
  }

  const candidate: PendulumParameters = {
    length: c.length ?? current.length,
    releaseAngle: c.releaseAngle ?? current.releaseAngle,
    mass: c.mass ?? current.mass,
    gravity: nextGravity,
    initialAngularVelocity: c.initialAngularVelocity ?? current.initialAngularVelocity,
  };

  const validation = validatePendulumParameters(candidate);
  if (!validation.success) return null;
  const next = validation.data;

  const changes: ExperimentChangeRow[] = [];
  if (!approxEqual(current.length, next.length)) {
    changes.push({
      key: "length",
      label: "Length",
      before: fmtNum(current.length, 2, "m"),
      after: fmtNum(next.length, 2, "m"),
    });
  }
  if (!approxEqual(current.releaseAngle, next.releaseAngle)) {
    changes.push({
      key: "releaseAngle",
      label: "Release angle",
      before: fmtNum(current.releaseAngle, 1, "°"),
      after: fmtNum(next.releaseAngle, 1, "°"),
    });
  }
  if (!approxEqual(current.mass, next.mass)) {
    changes.push({
      key: "mass",
      label: "Mass",
      before: fmtNum(current.mass, 2, "kg"),
      after: fmtNum(next.mass, 2, "kg"),
    });
  }
  if (!approxEqual(current.gravity, next.gravity)) {
    changes.push({
      key: "gravity",
      label: nextEnvironment ? `Gravity (${nextEnvironment})` : "Gravity",
      before: fmtNum(current.gravity, 2, "m/s²"),
      after: fmtNum(next.gravity, 2, "m/s²"),
    });
  }
  const nextOmega = next.initialAngularVelocity ?? 0;
  if (!approxEqual(current.initialAngularVelocity, nextOmega)) {
    changes.push({
      key: "initialAngularVelocity",
      label: "Initial angular velocity",
      before: fmtNum(current.initialAngularVelocity, 2, "rad/s"),
      after: fmtNum(nextOmega, 2, "rad/s"),
    });
  }

  if (changes.length === 0) return null;

  const beforePred = calculatePendulumPredictions(current);
  const afterPred = calculatePendulumPredictions(next);

  const predictions: ExperimentPredictionRow[] = [
    {
      label: "Period (T)",
      before: fmtNum(beforePred.nonlinearPeriod, 3, "s"),
      after: fmtNum(afterPred.nonlinearPeriod, 3, "s"),
    },
    {
      label: "Small-angle error",
      before: fmtNum(beforePred.approximationErrorPercent, 2, "%"),
      after: fmtNum(afterPred.approximationErrorPercent, 2, "%"),
    },
    {
      label: "Max speed",
      before: fmtNum(beforePred.maxSpeed, 2, "m/s"),
      after: fmtNum(afterPred.maxSpeed, 2, "m/s"),
    },
  ];

  return {
    id: actionId,
    title: proposal.title.trim(),
    reason: proposal.reason.trim(),
    changes,
    predictions,
    patch: {
      lab: "pendulum",
      nextParameters: next,
      nextEnvironment,
    },
    sourceStateKey,
  };
}

function buildSpringAction(
  proposal: RawExperimentProposal,
  snapshot: Extract<TutorContextSnapshot, { lab: "spring" }>,
  actionId: string,
  sourceStateKey: string
): ValidatedExperimentAction | null {
  const c = proposal.changes;
  const current = snapshot.parameters;

  const candidate: SpringParameters = {
    mass: c.mass ?? current.mass,
    springConstant: c.springConstant ?? current.springConstant,
    initialDisplacement: c.initialDisplacement ?? current.initialDisplacement,
    initialVelocity: c.initialVelocity ?? current.initialVelocity,
    dampingCoefficient: c.dampingCoefficient ?? current.dampingCoefficient,
  };

  const validation = validateSpringParameters(candidate);
  if (!validation.success) return null;
  const next = validation.data;

  const changes: ExperimentChangeRow[] = [];
  if (!approxEqual(current.mass, next.mass)) {
    changes.push({
      key: "mass",
      label: "Mass",
      before: fmtNum(current.mass, 2, "kg"),
      after: fmtNum(next.mass, 2, "kg"),
    });
  }
  if (!approxEqual(current.springConstant, next.springConstant)) {
    changes.push({
      key: "springConstant",
      label: "Spring constant (k)",
      before: fmtNum(current.springConstant, 1, "N/m"),
      after: fmtNum(next.springConstant, 1, "N/m"),
    });
  }
  if (!approxEqual(current.initialDisplacement, next.initialDisplacement)) {
    changes.push({
      key: "initialDisplacement",
      label: "Initial displacement",
      before: fmtNum(current.initialDisplacement, 2, "m"),
      after: fmtNum(next.initialDisplacement, 2, "m"),
    });
  }
  if (!approxEqual(current.initialVelocity, next.initialVelocity)) {
    changes.push({
      key: "initialVelocity",
      label: "Initial velocity",
      before: fmtNum(current.initialVelocity, 2, "m/s"),
      after: fmtNum(next.initialVelocity, 2, "m/s"),
    });
  }
  if (!approxEqual(current.dampingCoefficient, next.dampingCoefficient)) {
    changes.push({
      key: "dampingCoefficient",
      label: "Damping (c)",
      before: fmtNum(current.dampingCoefficient, 2, "N·s/m"),
      after: fmtNum(next.dampingCoefficient, 2, "N·s/m"),
    });
  }

  if (changes.length === 0) return null;

  const beforePred = calculateSpringPredictions(current);
  const afterPred = calculateSpringPredictions(next);

  const predictions: ExperimentPredictionRow[] = [
    {
      label: "Regime",
      before: beforePred.regimeLabel,
      after: afterPred.regimeLabel,
    },
    {
      label: "Natural period",
      before: fmtNum(beforePred.naturalPeriod, 3, "s"),
      after: fmtNum(afterPred.naturalPeriod, 3, "s"),
    },
    {
      label: "Initial energy",
      before: fmtNum(beforePred.initialEnergy, 3, "J"),
      after: fmtNum(afterPred.initialEnergy, 3, "J"),
    },
  ];

  return {
    id: actionId,
    title: proposal.title.trim(),
    reason: proposal.reason.trim(),
    changes,
    predictions,
    patch: {
      lab: "spring",
      nextParameters: next,
    },
    sourceStateKey,
  };
}

/**
 * Checks whether an experiment suggestion was generated for a different parameter state
 * than the one currently loaded in the laboratory.
 */
export function isExperimentActionStale(
  action: ValidatedExperimentAction,
  currentSnapshotKey: string
): boolean {
  return action.sourceStateKey !== currentSnapshotKey;
}
