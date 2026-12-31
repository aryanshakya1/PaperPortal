import { describe, expect, it } from "vitest";
import { GRAVITY_PRESETS } from "@/lib/physics";
import { parseRawDiagramRecognition } from "@/lib/ai/schemas";
import { normalizeDiagramRecognition } from "@/lib/recognition/normalize";
import type { RawDiagramRecognition } from "@/lib/recognition/types";

const missing = { value: null, unit: null, status: "missing" as const, evidence: null };

function makeBaseRaw(overrides?: Partial<RawDiagramRecognition>): RawDiagramRecognition {
  return {
    classification: "projectile",
    parameters: {
      initialVelocity: { value: 20, unit: "m/s", status: "detected", evidence: "v0 = 20 m/s" },
      launchAngle: { value: 45, unit: "deg", status: "detected", evidence: "θ = 45°" },
      initialHeight: { value: 0, unit: "m", status: "detected", evidence: "h0 = 0 m" },
      gravity: { value: 9.81, unit: "m/s²", status: "detected", evidence: "g = 9.81 m/s²" },
      mass: missing,
    },
    environment: "unknown",
    warnings: [],
    summary: "Standard projectile launched from level ground.",
    ...overrides,
  };
}

describe("Group A — Zod recognition schemas", () => {
  it("accepts valid projectile, free-fall, unsupported, and unrelated payloads", () => {
    expect(parseRawDiagramRecognition(makeBaseRaw()).classification).toBe("projectile");

    const unsupported = makeBaseRaw({
      classification: "unsupported",
      parameters: {
        initialVelocity: missing,
        launchAngle: missing,
        initialHeight: missing,
        gravity: missing,
        mass: missing,
      },
      summary: "Appears to be a simple pendulum diagram.",
    });
    expect(parseRawDiagramRecognition(unsupported).classification).toBe("unsupported");
  });

  it("rejects invalid classification, non-finite numbers, and missing/detected mismatch", () => {
    expect(() =>
      parseRawDiagramRecognition({ ...makeBaseRaw(), classification: "quantum_tunneling" })
    ).toThrow();

    expect(() =>
      parseRawDiagramRecognition(
        makeBaseRaw({
          parameters: {
            ...makeBaseRaw().parameters,
            initialVelocity: { value: 10, unit: "m/s", status: "missing", evidence: null },
          },
        })
      )
    ).toThrow();

    expect(() =>
      parseRawDiagramRecognition(
        makeBaseRaw({
          parameters: {
            ...makeBaseRaw().parameters,
            initialVelocity: { value: null, unit: "m/s", status: "detected", evidence: "v0" },
          },
        })
      )
    ).toThrow();
  });
});

describe("Group C & D — Parameter provenance, defaults, and bounds", () => {
  it("suggests Earth gravity & 1 kg mass when unspecified, without inventing speed", () => {
    const raw = makeBaseRaw({
      classification: "elevated_projectile",
      parameters: {
        initialVelocity: missing,
        launchAngle: { value: 30, unit: "°", status: "detected", evidence: "30°" },
        initialHeight: missing,
        gravity: missing,
        mass: missing,
      },
    });

    const norm = normalizeDiagramRecognition(raw);
    expect(norm.parameters.gravity.source).toBe("suggested");
    expect(norm.parameters.gravity.value).toBe(GRAVITY_PRESETS.earth.gravity);
    expect(norm.parameters.mass.source).toBe("suggested");
    expect(norm.parameters.mass.value).toBe(1);
    expect(norm.parameters.initialVelocity.source).toBe("missing");
    expect(norm.parameters.initialVelocity.value).toBeNull();
    expect(norm.parameters.initialHeight.source).toBe("missing");
  });

  it("handles free fall, horizontal launch, and vertical launch inferences", () => {
    const freeFall = normalizeDiagramRecognition(
      makeBaseRaw({
        classification: "free_fall",
        parameters: {
          initialVelocity: missing,
          launchAngle: missing,
          initialHeight: { value: 45, unit: "m", status: "detected", evidence: "45 m" },
          gravity: { value: 9.81, unit: "m/s²", status: "detected", evidence: "9.81" },
          mass: missing,
        },
      })
    );
    expect(freeFall.parameters.initialVelocity.value).toBe(0);
    expect(freeFall.parameters.initialVelocity.source).toBe("inferred");
    expect(freeFall.parameters.launchAngle.source).toBe("suggested");

    const horiz = normalizeDiagramRecognition(
      makeBaseRaw({
        classification: "horizontal_launch",
        parameters: {
          initialVelocity: { value: 15, unit: "m/s", status: "detected", evidence: "15 m/s" },
          launchAngle: missing,
          initialHeight: { value: 12, unit: "m", status: "detected", evidence: "12 m" },
          gravity: missing,
          mass: missing,
        },
      })
    );
    expect(horiz.parameters.launchAngle.value).toBe(0);
    expect(horiz.parameters.launchAngle.source).toBe("inferred");
  });

  it("infers planetary gravity and flags conflicts without silently overwriting", () => {
    const moon = normalizeDiagramRecognition(
      makeBaseRaw({
        environment: "moon",
        parameters: {
          ...makeBaseRaw().parameters,
          gravity: missing,
        },
      })
    );
    expect(moon.parameters.gravity.value).toBe(GRAVITY_PRESETS.moon.gravity);
    expect(moon.parameters.gravity.source).toBe("inferred");
    expect(moon.environment).toBe("moon");

    const conflict = normalizeDiagramRecognition(
      makeBaseRaw({
        environment: "moon",
        parameters: {
          ...makeBaseRaw().parameters,
          gravity: { value: 9.81, unit: "m/s²", status: "detected", evidence: "g = 9.81" },
        },
      })
    );
    expect(conflict.parameters.gravity.source).toBe("uncertain");
    expect(conflict.parameters.gravity.requiresConfirmation).toBe(true);
    expect(conflict.warnings.length).toBeGreaterThan(0);
  });

  it("flags out-of-bounds values and downward launch angles without clamping", () => {
    const norm = normalizeDiagramRecognition(
      makeBaseRaw({
        parameters: {
          initialVelocity: { value: 350, unit: "m/s", status: "detected", evidence: "350 m/s" },
          launchAngle: { value: -20, unit: "deg", status: "detected", evidence: "-20°" },
          initialHeight: { value: 0, unit: "m", status: "detected", evidence: "0 m" },
          gravity: { value: 9.81, unit: "m/s²", status: "detected", evidence: "9.81" },
          mass: missing,
        },
      })
    );
    expect(norm.parameters.initialVelocity.value).toBe(350);
    expect(norm.parameters.initialVelocity.requiresConfirmation).toBe(true);
    expect(norm.parameters.launchAngle.value).toBe(-20);
    expect(norm.parameters.launchAngle.issue).toContain("Downward");
  });
});
