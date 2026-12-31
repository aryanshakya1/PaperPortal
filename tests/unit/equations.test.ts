import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  calculateProjectileState,
  calculateProjectileSummary,
} from "@/lib/physics";
import { buildEquationEntries } from "@/lib/discovery/equations";

describe("Group E — Live Equation Inspector", () => {
  it("uses equal-height shortcut only when h0 = 0 and switches to general formula for h0 > 0", () => {
    const gParams = DEFAULT_PROJECTILE_PARAMETERS;
    const gSummary = calculateProjectileSummary(gParams);
    const gState = calculateProjectileState(gParams, 0);
    const groundEntries = buildEquationEntries(gParams, gSummary, gState);

    const gRange = groundEntries.find((e) => e.id === "range");
    expect(gRange?.symbolicLatex).toContain("\\sin(2\\theta)");

    const eParams = { ...gParams, initialVelocity: 25, launchAngle: 30, initialHeight: 10 };
    const eSummary = calculateProjectileSummary(eParams);
    const eState = calculateProjectileState(eParams, 0);
    const elevatedEntries = buildEquationEntries(eParams, eSummary, eState);

    const eRange = elevatedEntries.find((e) => e.id === "range");
    const eTof = elevatedEntries.find((e) => e.id === "tof");
    expect(eRange?.symbolicLatex).toBe("R = v_x T");
    expect(eTof?.symbolicLatex).toContain("2gh_0");
    expect(eRange?.resultLatex).toContain("69.02");
  });

  it("produces clean finite LaTeX strings for free fall (zero speed)", () => {
    const ff = {
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 45,
      gravity: 9.81,
      mass: 1,
    };
    const summary = calculateProjectileSummary(ff);
    const state = calculateProjectileState(ff, 0);
    const entries = buildEquationEntries(ff, summary, state);
    for (const entry of entries) {
      expect(entry.resultLatex).not.toContain("NaN");
      expect(entry.substitutionLatex).not.toContain("NaN");
    }
  });
});
