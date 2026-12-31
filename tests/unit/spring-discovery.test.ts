import { describe, expect, it } from "vitest";
import { DEFAULT_SPRING_PARAMETERS, dampingRatioToCoefficient } from "@/lib/physics/spring";
import { buildSpringPath, computeSpringLayout } from "@/lib/visualization/spring-geometry";
import {
  buildFourRegimeScenarios,
  computeSpringComparisonResults,
  generateSpringComparisonInsights,
} from "@/lib/discovery/spring-comparison";
import {
  SPRING_DISCOVERIES,
  buildSpringDiscoveryScenarios,
} from "@/lib/discovery/spring-discoveries";
import { buildSpringEquationEntries } from "@/lib/discovery/spring-equations";
import { evaluateSpringState, calculateSpringPredictions } from "@/lib/physics/spring";
import { normalizeDiagramRecognition } from "@/lib/recognition/normalize";
import {
  buildSpringTransferQuery,
  parseSpringTransferParams,
} from "@/lib/recognition/spring-transfer";
import { parseRawDiagramRecognition } from "@/lib/ai/schemas";

const missing = { value: null, unit: null, status: "missing" as const, evidence: null };

describe("Spring-Mass — Recognition & URL transfer (Test T)", () => {
  it("normalizes spring_mass units (g -> kg, cm -> m, N/cm -> N/m, kN/m -> N/m) and suggests missing damping", () => {
    const raw = parseRawDiagramRecognition({
      classification: "spring_mass",
      parameters: {
        initialVelocity: { value: 0, unit: "m/s", status: "detected", evidence: "v0 = 0 m/s" },
        launchAngle: missing,
        initialHeight: missing,
        gravity: missing,
        mass: { value: 500, unit: "g", status: "detected", evidence: "m = 500 g" },
        springConstant: { value: 0.2, unit: "N/cm", status: "detected", evidence: "k = 0.2 N/cm" },
        initialDisplacement: { value: -15, unit: "cm", status: "detected", evidence: "x0 = -15 cm" },
        dampingCoefficient: missing,
      },
      environment: "unknown",
      warnings: [],
      summary: "Horizontal spring",
    });

    const norm = normalizeDiagramRecognition(raw);
    expect(norm.isSupported).toBe(true);
    expect(norm.springParameters?.mass.value).toBeCloseTo(0.5, 8);
    expect(norm.springParameters?.mass.converted).toBe(true);
    expect(norm.springParameters?.springConstant.value).toBeCloseTo(20, 8);
    expect(norm.springParameters?.springConstant.converted).toBe(true);
    expect(norm.springParameters?.initialDisplacement.value).toBeCloseTo(-0.15, 8);
    expect(norm.springParameters?.initialVelocity.value).toBe(0);
    expect(norm.springParameters?.dampingCoefficient.source).toBe("suggested");
    expect(norm.springParameters?.dampingCoefficient.value).toBe(0);
  });

  it("round-trips critical damping through URL transfer while preserving exact regime classification", () => {
    const cCrit = dampingRatioToCoefficient(1, 1, 25);
    const params = { mass: 1, springConstant: 25, initialDisplacement: 0.2, initialVelocity: 0, dampingCoefficient: cCrit };
    const q = buildSpringTransferQuery(params, "scan");
    const parsed = parseSpringTransferParams(new URLSearchParams(q));
    expect(parsed).not.toBeNull();
    expect(parsed?.source).toBe("scan");
    expect(calculateSpringPredictions(parsed!.parameters).regime).toBe("critical");

    expect(parseSpringTransferParams(new URLSearchParams("m=0&k=20&x=0.2&v=0&c=0"))).toBeNull();
  });
});

describe("Spring-Mass — Compare, discoveries, geometry & equations (Tests U, V)", () => {
  it("does not mutate base parameters across all 6 discoveries", () => {
    const userBase = { mass: 2, springConstant: 35, initialDisplacement: -0.25, initialVelocity: 0.3, dampingCoefficient: 1.5 };
    const snap = { ...userBase };
    for (const d of SPRING_DISCOVERIES) {
      buildSpringDiscoveryScenarios(d.id, userBase);
      expect(userBase).toEqual(snap);
    }
  });

  it("generates safe insights, valid spring SVG paths, and clean KaTeX equations across all regimes", () => {
    const comp = computeSpringComparisonResults(buildFourRegimeScenarios(DEFAULT_SPRING_PARAMETERS));
    expect(comp.results).toHaveLength(4);
    expect(generateSpringComparisonInsights(comp.results).length).toBeGreaterThanOrEqual(1);

    const layout = computeSpringLayout(390, 260, 0.2);
    expect(layout.equilibriumX - layout.displacementDomain * layout.pixelsPerMetre - layout.blockWidth / 2).toBeGreaterThan(layout.wallX);
    const path = buildSpringPath(layout.wallX, layout.equilibriumX + 20, layout.springY, layout.coilCount);
    expect(path.startsWith("M ")).toBe(true);
    expect(path).not.toContain("NaN");

    for (const r of comp.results) {
      const s = evaluateSpringState(r.scenario.parameters, 0.5, r.predictions);
      const eqs = buildSpringEquationEntries(r.scenario.parameters, r.predictions, s);
      for (const e of eqs) {
        expect(e.resultLatex).not.toContain("NaN");
        expect(e.resultLatex).not.toContain("-0.00");
        expect(e.badgeLabel).not.toBe("Flight");
      }
    }
  });
});
