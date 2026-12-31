import {
  GRAVITY_PRESETS,
  calculateProjectileState,
  calculateProjectileSummary,
  sampleProjectileTrajectory,
  type ProjectileParameters,
  type ProjectileState,
  type ProjectileSummary,
} from "@/lib/physics";
import type { ProjectileViewport, PlotPadding } from "@/lib/visualization/coordinates";
import { formatScientific } from "@/lib/lab/projectile-lab";

export type ComparisonWorldId = "earth" | "moon" | "mars" | "jupiter" | "custom";

export interface ComparisonScenario {
  readonly id: string;
  readonly name: string;
  readonly parameters: ProjectileParameters;
  readonly color: string;
  readonly dashArray?: string;
  readonly marker: "circle" | "square" | "diamond" | "triangle";
}

export interface ComparisonResult {
  readonly scenario: ComparisonScenario;
  readonly summary: ProjectileSummary;
  readonly trajectory: readonly ProjectileState[];
}

export interface ComparisonSnapshot {
  readonly scenarioId: string;
  readonly state: ProjectileState;
  readonly landed: boolean;
}

export interface ComparisonInsight {
  readonly id: string;
  readonly text: string;
}

export const WORLD_STYLE_MAP: Readonly<
  Record<ComparisonWorldId, { label: string; color: string; dashArray?: string; marker: ComparisonScenario["marker"] }>
> = {
  earth: { label: "Earth", color: "#60A5FA", marker: "circle" },
  moon: { label: "Moon", color: "#C4B5FD", dashArray: "8 5", marker: "diamond" },
  mars: { label: "Mars", color: "#FB923C", dashArray: "4 4", marker: "square" },
  jupiter: { label: "Jupiter", color: "#FACC15", dashArray: "12 4 3 4", marker: "triangle" },
  custom: { label: "Custom", color: "#2DD4BF", dashArray: "2 3", marker: "circle" },
};

/**
 * Builds planetary comparison scenarios preserving velocity, angle, height, and mass.
 * Only gravitational acceleration varies between worlds.
 */
export function buildPlanetaryScenarios(
  baseParameters: ProjectileParameters,
  selectedWorlds: readonly ComparisonWorldId[]
): ComparisonScenario[] {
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
      },
      color: style.color,
      dashArray: style.dashArray,
      marker: style.marker,
    };
  });
}

/**
 * Evaluates summaries and deterministic trajectories for any set of scenarios.
 */
export function computeComparisonResults(
  scenarios: readonly ComparisonScenario[],
  samplesPerScenario = 120
): ComparisonResult[] {
  return scenarios.map((scenario) => ({
    scenario,
    summary: calculateProjectileSummary(scenario.parameters),
    trajectory: sampleProjectileTrajectory(scenario.parameters, samplesPerScenario),
  }));
}

/**
 * Returns the longest physical flight duration across all compared scenarios.
 */
export function getLongestFlightTime(results: readonly ComparisonResult[]): number {
  if (results.length === 0) return 0;
  return results.reduce((max, r) => Math.max(max, r.summary.timeOfFlight), 0);
}

/**
 * Evaluates every compared scenario at the same shared physical elapsed time.
 * Landed scenarios clamp at their own impact state.
 */
export function evaluateComparisonAtTime(
  results: readonly ComparisonResult[],
  elapsedTime: number
): ComparisonSnapshot[] {
  const safeTime = Number.isFinite(elapsedTime) && elapsedTime > 0 ? elapsedTime : 0;
  return results.map((r) => {
    const tof = r.summary.timeOfFlight;
    const state = calculateProjectileState(r.scenario.parameters, safeTime);
    return {
      scenarioId: r.scenario.id,
      state,
      landed: tof <= 0 || safeTime >= tof - 1e-9,
    };
  });
}

/**
 * Computes ONE shared true-scale (equal pixels-per-metre) viewport fitting every
 * compared trajectory simultaneously without independent normalization.
 */
export function calculateSharedViewport(
  results: readonly ComparisonResult[],
  width: number,
  height: number,
  padding: PlotPadding,
  headroomRatio = 0.14
): ProjectileViewport {
  const plotWidth = Math.max(1, width - padding.left - padding.right);
  const plotHeight = Math.max(1, height - padding.top - padding.bottom);

  let maxRange = 0;
  let maxHeight = 0;

  for (const r of results) {
    maxRange = Math.max(maxRange, r.summary.horizontalRange, r.summary.apex.x);
    maxHeight = Math.max(
      maxHeight,
      r.scenario.parameters.initialHeight,
      r.summary.maximumHeight,
      r.summary.apex.y
    );
  }

  let requiredSpanX = maxRange > 0 ? maxRange * (1 + headroomRatio) : 0;
  let requiredSpanY = maxHeight > 0 ? maxHeight * (1 + headroomRatio) : 0;

  if (requiredSpanX === 0 && requiredSpanY === 0) {
    requiredSpanX = 1;
    requiredSpanY = 1;
  } else if (requiredSpanX === 0) {
    requiredSpanX = requiredSpanY * (plotWidth / plotHeight) * 0.5;
  } else if (requiredSpanY === 0) {
    requiredSpanY = requiredSpanX * (plotHeight / plotWidth) * 0.5;
  }

  const pixelsPerMetre = Math.min(plotWidth / requiredSpanX, plotHeight / requiredSpanY);
  const worldMaxX = plotWidth / pixelsPerMetre;
  const worldMaxY = plotHeight / pixelsPerMetre;
  const isVerticalOnly = maxRange === 0;

  return {
    width,
    height,
    padding,
    plotWidth,
    plotHeight,
    worldMinX: isVerticalOnly ? -worldMaxX / 2 : 0,
    worldMaxX: isVerticalOnly ? worldMaxX / 2 : worldMaxX,
    worldMinY: 0,
    worldMaxY,
    pixelsPerMetre,
    originScreenX: isVerticalOnly ? padding.left + plotWidth / 2 : padding.left,
    originScreenY: height - padding.bottom,
  };
}

/**
 * Generates concise, deterministic scientific insights using full-precision engine outputs.
 * Zero division-by-zero risks, zero NaN/Infinity strings.
 */
export function generateComparisonInsights(
  results: readonly ComparisonResult[]
): ComparisonInsight[] {
  if (results.length === 0) return [];

  const insights: ComparisonInsight[] = [];

  if (results.length === 1) {
    insights.push({
      id: "single-world",
      text: `Showing ${results[0].scenario.name} only. Select another world in the legend to compare trajectories side by side.`,
    });
    return insights;
  }

  const allZeroRange = results.every((r) => r.summary.horizontalRange < 1e-6);
  const allEqualHeight = results.every((r) => r.scenario.parameters.initialHeight === 0);

  if (allZeroRange) {
    const longest = results.reduce((a, b) =>
      b.summary.timeOfFlight > a.summary.timeOfFlight ? b : a
    );
    const shortest = results.reduce((a, b) =>
      b.summary.timeOfFlight < a.summary.timeOfFlight ? b : a
    );
    if (longest.summary.timeOfFlight > 0) {
      insights.push({
        id: "vertical-duration",
        text: `In vertical motion, horizontal range is 0 m for all worlds. ${longest.scenario.name} stays airborne longest (${formatScientific(longest.summary.timeOfFlight)} s vs ${formatScientific(shortest.summary.timeOfFlight)} s on ${shortest.scenario.name}).`,
      });
    } else {
      insights.push({
        id: "zero-duration",
        text: "All selected scenarios make immediate ground contact (0.00 s flight duration).",
      });
    }
    return insights;
  }

  // Earth reference comparison when Earth is included
  const earth = results.find((r) => r.scenario.id === "earth");
  const longestRange = results.reduce((a, b) =>
    b.summary.horizontalRange > a.summary.horizontalRange ? b : a
  );
  const shortestRange = results.reduce((a, b) =>
    b.summary.horizontalRange < a.summary.horizontalRange ? b : a
  );

  if (earth && earth.summary.horizontalRange > 1e-6 && longestRange.scenario.id !== "earth") {
    const ratio = longestRange.summary.horizontalRange / earth.summary.horizontalRange;
    const extraRange = longestRange.summary.horizontalRange - earth.summary.horizontalRange;
    const extraTime = longestRange.summary.timeOfFlight - earth.summary.timeOfFlight;
    insights.push({
      id: "earth-ratio",
      text: `On ${longestRange.scenario.name}, the projectile travels ${formatScientific(ratio)}× as far as Earth (+${formatScientific(extraRange)} m farther, +${formatScientific(extraTime)} s longer flight).`,
    });
  } else {
    const diff = longestRange.summary.horizontalRange - shortestRange.summary.horizontalRange;
    if (Math.abs(diff) < 1e-4) {
      insights.push({
        id: "equal-range",
        text: `All compared scenarios achieve the same horizontal range (${formatScientific(longestRange.summary.horizontalRange)} m).`,
      });
    } else {
      insights.push({
        id: "range-spread",
        text: `${longestRange.scenario.name} achieves the longest range (${formatScientific(longestRange.summary.horizontalRange)} m) — ${formatScientific(diff)} m farther than ${shortestRange.scenario.name} (${formatScientific(shortestRange.summary.horizontalRange)} m).`,
      });
    }
  }

  if (allEqualHeight) {
    const impactSpeed = results[0].summary.impactSpeed;
    insights.push({
      id: "equal-impact-speed",
      text: `Because launch and landing heights match (h₀ = 0 m) with no drag, impact speed equals initial speed (${formatScientific(impactSpeed)} m/s) on every world.`,
    });
  } else {
    insights.push({
      id: "elevated-impact-speed",
      text: "With an elevated launch (h₀ > 0 m), gravitational potential energy converts to kinetic energy during descent — impact speed increases with gravity.",
    });
  }

  return insights;
}
