import {
  calculateSpringPredictions,
  dampingRatioToCoefficient,
  evaluateSpringState,
  type SpringParameters,
  type SpringPredictions,
  type SpringState,
} from "@/lib/physics/spring";
import { formatScientific } from "@/lib/lab/projectile-lab";
import type { ComparisonInsight } from "./comparison";

export interface SpringScenario {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly parameters: SpringParameters;
  readonly color: string;
}

export interface SpringComparisonResult {
  readonly scenario: SpringScenario;
  readonly predictions: SpringPredictions;
}

export function buildFourRegimeScenarios(base: SpringParameters): SpringScenario[] {
  const { mass: m, springConstant: k } = base;
  return [
    {
      id: "undamped",
      name: "Undamped",
      subtitle: "ζ = 0",
      color: "#60A5FA",
      parameters: { ...base, dampingCoefficient: 0 },
    },
    {
      id: "underdamped",
      name: "Underdamped",
      subtitle: "ζ = 0.2",
      color: "#2DD4BF",
      parameters: { ...base, dampingCoefficient: dampingRatioToCoefficient(0.2, m, k) },
    },
    {
      id: "critical",
      name: "Critical",
      subtitle: "ζ = 1",
      color: "#C4B5FD",
      parameters: { ...base, dampingCoefficient: dampingRatioToCoefficient(1, m, k) },
    },
    {
      id: "overdamped",
      name: "Overdamped",
      subtitle: "ζ = 2",
      color: "#FB923C",
      parameters: { ...base, dampingCoefficient: dampingRatioToCoefficient(2, m, k) },
    },
  ];
}

export function computeSpringComparisonResults(
  scenarios: readonly SpringScenario[]
): { results: SpringComparisonResult[]; sharedDuration: number; sharedBound: number } {
  const results = scenarios.map((scenario) => ({
    scenario,
    predictions: calculateSpringPredictions(scenario.parameters),
  }));

  const hasMotion = results.some((r) => !r.predictions.isStationary);
  const maxPeriod = results.reduce((max, r) => Math.max(max, r.predictions.naturalPeriod), 0);
  const sharedDuration = hasMotion ? Math.min(20, Math.max(4, maxPeriod * 4.5)) : 0;
  const sharedBound = results.reduce(
    (max, r) => Math.max(max, r.predictions.displacementBound),
    0.2
  );

  return { results, sharedDuration, sharedBound };
}

export function evaluateSpringComparisonAtTime(
  results: readonly SpringComparisonResult[],
  elapsedTime: number
): Record<string, SpringState> {
  const out: Record<string, SpringState> = {};
  for (const r of results) {
    out[r.scenario.id] = evaluateSpringState(r.scenario.parameters, elapsedTime, r.predictions);
  }
  return out;
}

export function generateSpringComparisonInsights(
  results: readonly SpringComparisonResult[]
): ComparisonInsight[] {
  if (results.length === 0) return [];
  if (results.every((r) => r.predictions.isStationary)) {
    return [
      {
        id: "stationary",
        text: "With zero initial displacement and velocity, all compared oscillators remain at equilibrium (x = 0 m, E = 0 J).",
      },
    ];
  }

  const ids = new Set(results.map((r) => r.scenario.id));
  if (ids.has("undamped") && ids.has("underdamped") && ids.has("critical") && ids.has("overdamped")) {
    return [
      { id: "undamped", text: "Undamped: retains 100% of its initial mechanical energy." },
      { id: "underdamped", text: "Underdamped: oscillates with progressively decreasing amplitude as energy dissipates." },
      { id: "critical", text: "Critical: approaches equilibrium rapidly without repeated oscillations." },
      { id: "overdamped", text: "Overdamped: returns more gradually through two exponentially decaying modes." },
    ];
  }

  if (results.length === 2) {
    const [a, b] = results;
    const tA = a.predictions.naturalPeriod;
    const tB = b.predictions.naturalPeriod;
    if (Math.abs(tA - tB) < 1e-4) {
      return [
        {
          id: "same-period",
          text: `Both systems share the exact same natural period (${formatScientific(tA, 3)} s), while energy scales as kA²/2.`,
        },
      ];
    }
    const ratio = Math.max(tA, tB) / Math.min(tA, tB);
    const slower = tA > tB ? a : b;
    const faster = tA > tB ? b : a;
    return [
      {
        id: "period-ratio",
        text: `${slower.scenario.name} takes about ${formatScientific(ratio)}× as long to complete one oscillation as ${faster.scenario.name} (${formatScientific(slower.predictions.naturalPeriod, 3)} s vs ${formatScientific(faster.predictions.naturalPeriod, 3)} s).`,
      },
    ];
  }

  return [
    {
      id: "general",
      text: "All scenarios are evaluated simultaneously at the exact same physical time and displacement scale.",
    },
  ];
}
