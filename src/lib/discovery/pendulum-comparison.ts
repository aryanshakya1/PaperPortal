import { GRAVITY_PRESETS } from "@/lib/physics";
import {
  calculatePendulumPredictions,
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
  type PendulumParameters,
  type PendulumPredictions,
  type PendulumState,
  type PendulumTrajectory,
} from "@/lib/physics/pendulum";
import { formatScientific } from "@/lib/lab/projectile-lab";
import { WORLD_STYLE_MAP, type ComparisonInsight, type ComparisonWorldId } from "./comparison";

export interface PendulumScenario {
  readonly id: string;
  readonly name: string;
  readonly parameters: PendulumParameters;
  readonly color: string;
}

export interface PendulumComparisonResult {
  readonly scenario: PendulumScenario;
  readonly predictions: PendulumPredictions;
  readonly trajectory: PendulumTrajectory;
}

export function buildPendulumWorldScenarios(
  baseParameters: PendulumParameters,
  selectedWorlds: readonly ComparisonWorldId[]
): PendulumScenario[] {
  const unique = Array.from(new Set(selectedWorlds));
  const ids = unique.length > 0 ? unique : (["earth"] as const);

  return ids.map((worldId) => {
    const style = WORLD_STYLE_MAP[worldId];
    const gravity =
      worldId === "custom" ? baseParameters.gravity : GRAVITY_PRESETS[worldId].gravity;
    return {
      id: worldId,
      name: style.label,
      parameters: {
        ...baseParameters,
        gravity,
        initialAngularVelocity: 0,
      },
      color: style.color,
    };
  });
}

/**
 * Computes deterministic trajectories for all compared scenarios covering
 * the full shared observation duration so faster pendulums keep oscillating
 * while slower pendulums complete their cycles.
 */
export function computePendulumComparisonResults(
  scenarios: readonly PendulumScenario[],
  cyclesForLongest = 4
): { results: PendulumComparisonResult[]; sharedDuration: number } {
  const predsList = scenarios.map((s) => calculatePendulumPredictions(s.parameters));
  const hasMotion = predsList.some((p) => !p.isStationary);
  const longestPeriod = predsList.reduce(
    (max, p) => (p.isStationary ? max : Math.max(max, p.nonlinearPeriod)),
    0
  );
  // Keep shared duration practical for live watching while showcasing full phase spread
  const sharedDuration = hasMotion
    ? Math.min(40, Math.max(6, longestPeriod * Math.min(cyclesForLongest, 3)))
    : 0;

  const results: PendulumComparisonResult[] = scenarios.map((scenario, idx) => ({
    scenario,
    predictions: predsList[idx],
    trajectory: generatePendulumTrajectory(scenario.parameters, {
      duration: sharedDuration,
      samplesPerCycle: 72,
    }),
  }));

  return { results, sharedDuration };
}

export function evaluatePendulumComparisonAtTime(
  results: readonly PendulumComparisonResult[],
  elapsedTime: number
): Record<string, PendulumState> {
  const out: Record<string, PendulumState> = {};
  for (const r of results) {
    out[r.scenario.id] = samplePendulumStateAtTime(r.trajectory, elapsedTime);
  }
  return out;
}

export function generatePendulumInsights(
  results: readonly PendulumComparisonResult[]
): ComparisonInsight[] {
  if (results.length === 0) return [];
  if (results.length === 1) {
    return [
      {
        id: "single-world",
        text: `Showing ${results[0].scenario.name} only. Select another world to compare oscillation periods side by side.`,
      },
    ];
  }

  const allStationary = results.every((r) => r.predictions.isStationary);
  if (allStationary) {
    return [
      {
        id: "stationary",
        text: "At 0° release angle, all pendulums remain stationary in equilibrium (zero kinetic and potential energy).",
      },
    ];
  }

  const insights: ComparisonInsight[] = [];
  const earth = results.find((r) => r.scenario.id === "earth");
  const slowest = results.reduce((a, b) =>
    b.predictions.nonlinearPeriod > a.predictions.nonlinearPeriod ? b : a
  );
  const fastest = results.reduce((a, b) =>
    b.predictions.nonlinearPeriod < a.predictions.nonlinearPeriod ? b : a
  );

  if (
    earth &&
    !earth.predictions.isStationary &&
    slowest.scenario.id !== "earth" &&
    earth.predictions.nonlinearPeriod > 0
  ) {
    const ratio = slowest.predictions.nonlinearPeriod / earth.predictions.nonlinearPeriod;
    insights.push({
      id: "earth-period-ratio",
      text: `The same pendulum takes about ${formatScientific(ratio)}× as long to complete one oscillation on ${slowest.scenario.name} (${formatScientific(slowest.predictions.nonlinearPeriod)} s vs ${formatScientific(earth.predictions.nonlinearPeriod)} s on Earth).`,
    });
  } else if (Math.abs(slowest.predictions.nonlinearPeriod - fastest.predictions.nonlinearPeriod) < 1e-4) {
    insights.push({
      id: "equal-period",
      text: `All compared scenarios share the same oscillation period (${formatScientific(slowest.predictions.nonlinearPeriod)} s).`,
    });
  } else {
    const ratio =
      fastest.predictions.nonlinearPeriod > 0
        ? slowest.predictions.nonlinearPeriod / fastest.predictions.nonlinearPeriod
        : 1;
    insights.push({
      id: "period-spread",
      text: `${slowest.scenario.name} takes about ${formatScientific(ratio)}× as long to complete one oscillation as ${fastest.scenario.name} (${formatScientific(slowest.predictions.nonlinearPeriod)} s vs ${formatScientific(fastest.predictions.nonlinearPeriod)} s).`,
    });
  }

  const allSameLength = results.every(
    (r) => Math.abs(r.scenario.parameters.length - results[0].scenario.parameters.length) < 1e-6
  );
  const allSameAngle = results.every(
    (r) => Math.abs(r.scenario.parameters.releaseAngle - results[0].scenario.parameters.releaseAngle) < 1e-6
  );
  const diffMass = results.some(
    (r) => Math.abs(r.scenario.parameters.mass - results[0].scenario.parameters.mass) > 1e-6
  );

  if (diffMass && allSameLength && allSameAngle) {
    insights.push({
      id: "mass-energy",
      text: "Changing bob mass leaves the angular motion and period unchanged, while mechanical energy and string tension scale proportionally with mass.",
    });
  }

  return insights;
}
