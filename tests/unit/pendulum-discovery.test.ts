import { describe, expect, it } from "vitest";
import {
  DEFAULT_PENDULUM_PARAMETERS,
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
} from "@/lib/physics/pendulum";
import {
  buildPendulumWorldScenarios,
  computePendulumComparisonResults,
  evaluatePendulumComparisonAtTime,
  generatePendulumInsights,
} from "@/lib/discovery/pendulum-comparison";
import {
  PENDULUM_DISCOVERIES,
  buildPendulumDiscoveryScenarios,
} from "@/lib/discovery/pendulum-discoveries";
import { buildPendulumGraphData } from "@/lib/discovery/pendulum-graphs";
import { buildPendulumEquationEntries } from "@/lib/discovery/pendulum-equations";
import { normalizeDiagramRecognition } from "@/lib/recognition/normalize";
import {
  buildPendulumTransferQuery,
  parsePendulumTransferParams,
} from "@/lib/recognition/pendulum-transfer";
import { parseRawDiagramRecognition } from "@/lib/ai/schemas";

const missing = { value: null, unit: null, status: "missing" as const, evidence: null };

describe("Pendulum — Recognition & URL transfer (Group N)", () => {
  it("normalizes simple_pendulum units (cm -> m, g -> kg, rad -> deg) and suggests missing gravity", () => {
    const raw = parseRawDiagramRecognition({
      classification: "simple_pendulum",
      parameters: {
        initialVelocity: missing,
        launchAngle: { value: Math.PI / 6, unit: "rad", status: "detected", evidence: "π/6 rad" },
        initialHeight: missing,
        gravity: missing,
        mass: { value: 500, unit: "g", status: "detected", evidence: "m = 500 g" },
        length: { value: 200, unit: "cm", status: "detected", evidence: "L = 200 cm" },
      },
      environment: "unknown",
      warnings: [],
      summary: "Long pendulum sketch",
    });

    const normalized = normalizeDiagramRecognition(raw);
    expect(normalized.isSupported).toBe(true);
    expect(normalized.classification).toBe("simple_pendulum");
    expect(normalized.pendulumParameters?.length.value).toBeCloseTo(2, 8);
    expect(normalized.pendulumParameters?.length.converted).toBe(true);
    expect(normalized.pendulumParameters?.mass.value).toBeCloseTo(0.5, 8);
    expect(normalized.pendulumParameters?.mass.converted).toBe(true);
    expect(normalized.pendulumParameters?.releaseAngle.value).toBeCloseTo(30, 6);
    expect(normalized.pendulumParameters?.gravity.source).toBe("suggested");
    expect(normalized.pendulumParameters?.gravity.value).toBeCloseTo(9.81, 6);
  });

  it("preserves explicit zero release angle for simple_pendulum", () => {
    const raw = parseRawDiagramRecognition({
      classification: "simple_pendulum",
      parameters: {
        initialVelocity: missing,
        launchAngle: { value: 0, unit: "deg", status: "detected", evidence: "θ = 0°" },
        initialHeight: missing,
        gravity: { value: 9.81, unit: "m/s^2", status: "detected", evidence: "g = 9.81 m/s²" },
        mass: { value: 1, unit: "kg", status: "detected", evidence: "m = 1 kg" },
        length: { value: 1, unit: "m", status: "detected", evidence: "L = 1 m" },
      },
      environment: "unknown",
      warnings: [],
      summary: "Resting pendulum",
    });
    const normalized = normalizeDiagramRecognition(raw);
    expect(normalized.pendulumParameters?.releaseAngle.value).toBe(0);
    expect(normalized.pendulumParameters?.releaseAngle.source).toBe("detected");
  });

  it("round-trips valid pendulum transfer URLs and rejects invalid values", () => {
    const params = { length: 2.5, releaseAngle: -45, mass: 0.5, gravity: 1.62, initialAngularVelocity: 0 };
    const q = buildPendulumTransferQuery(params, "sample");
    const parsed = parsePendulumTransferParams(new URLSearchParams(q));
    expect(parsed).not.toBeNull();
    expect(parsed?.parameters.length).toBe(2.5);
    expect(parsed?.parameters.releaseAngle).toBe(-45);
    expect(parsed?.parameters.mass).toBe(0.5);
    expect(parsed?.environment).toBe("moon");
    expect(parsed?.source).toBe("sample");

    // Invalid bounds rejected
    expect(parsePendulumTransferParams(new URLSearchParams("length=0&angle=30&m=1&g=9.81"))).toBeNull();
    expect(parsePendulumTransferParams(new URLSearchParams("length=1&angle=120&m=1&g=9.81"))).toBeNull();
  });
});

describe("Pendulum — Comparison, graphs, equations & discoveries (Group O)", () => {
  it("evaluates independent pendulum periods across shared physical time without freezing faster worlds", () => {
    const scenarios = buildPendulumWorldScenarios(DEFAULT_PENDULUM_PARAMETERS, ["earth", "moon"]);
    const { results, sharedDuration } = computePendulumComparisonResults(scenarios, 3);
    expect(sharedDuration).toBeGreaterThan(10);

    const earthPeriod = results[0].predictions.nonlinearPeriod;
    const atThreeEarthCycles = evaluatePendulumComparisonAtTime(results, earthPeriod * 3.25);
    expect(atThreeEarthCycles.earth.completedCycles).toBe(3);
    expect(Math.abs(atThreeEarthCycles.earth.angleDeg)).toBeLessThan(5); // still oscillating!

    const insights = generatePendulumInsights(results);
    expect(insights[0].text).toContain("2.46×");
  });

  it("handles single-world comparison and stationary insights safely", () => {
    const single = computePendulumComparisonResults(
      buildPendulumWorldScenarios(DEFAULT_PENDULUM_PARAMETERS, ["mars"]),
      2
    );
    expect(generatePendulumInsights(single.results)).toHaveLength(1);

    const stationary = computePendulumComparisonResults(
      buildPendulumWorldScenarios({ ...DEFAULT_PENDULUM_PARAMETERS, releaseAngle: 0 }, ["earth", "moon"]),
      2
    );
    expect(generatePendulumInsights(stationary.results)[0].id).toBe("stationary");
  });

  it("does not mutate base parameters across all 5 pendulum discoveries", () => {
    const userBase = { length: 1.8, releaseAngle: 40, mass: 2.2, gravity: 3.71, initialAngularVelocity: 0 };
    const snap = { ...userBase };
    for (const d of PENDULUM_DISCOVERIES) {
      buildPendulumDiscoveryScenarios(d.id, userBase);
      expect(userBase).toEqual(snap);
    }
  });

  it("builds bounded graph data and clean KaTeX equations without NaN or -0.00", () => {
    const traj = generatePendulumTrajectory(DEFAULT_PENDULUM_PARAMETERS);
    const points = buildPendulumGraphData(traj, 200);
    expect(points.length).toBeGreaterThan(20);
    expect(points.length).toBeLessThanOrEqual(220);

    const state = samplePendulumStateAtTime(traj, traj.predictions.nonlinearPeriod / 4);
    const entries = buildPendulumEquationEntries(DEFAULT_PENDULUM_PARAMETERS, traj.predictions, state);
    expect(entries.length).toBe(12);
    for (const entry of entries) {
      expect(entry.resultLatex).not.toContain("NaN");
      expect(entry.substitutionLatex).not.toContain("NaN");
      expect(entry.resultLatex).not.toContain("-0.00");
    }
  });
});
