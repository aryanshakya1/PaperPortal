import { beforeEach, describe, expect, it } from "vitest";
import { analyzeDiagram } from "@/lib/ai/analyze-diagram";
import { DiagramAnalysisError } from "@/lib/ai/errors";
import { parseJpegDimensions, validateServerJpegImage } from "@/lib/server/image-validation";
import { checkRateLimit, resetRateLimitStoreForTests } from "@/lib/server/rate-limit";
import { buildLabTransferQuery, parseLabTransferParams } from "@/lib/recognition/lab-transfer";
import { INITIAL_PROJECTILE_LAB_STATE, projectileLabReducer } from "@/lib/lab/projectile-lab";
import { DEFAULT_PROJECTILE_PARAMETERS } from "@/lib/physics";

/** Minimal valid JPEG header carrying an SOF0 marker with custom width/height. */
function makeMinimalJpegHeader(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xc0, // SOF0
    0x00, 0x0b, // length = 11
    0x08, // precision
    (height >> 8) & 0xff,
    height & 0xff,
    (width >> 8) & 0xff,
    width & 0xff,
    0x01, // 1 component
    0x01,
    0x11,
    0x00,
    0xff, 0xd9, // EOI
  ]);
}

describe("Group E — Laboratory URL transfer & LOAD_EXPERIMENT", () => {
  it("round-trips validated parameters cleanly with zero image data", () => {
    const params = {
      initialVelocity: 25,
      launchAngle: 30,
      initialHeight: 10,
      gravity: 3.71,
      mass: 2,
    };

    const query = buildLabTransferQuery(params, "scan");
    expect(query).not.toContain("data:image");
    expect(query).not.toContain("base64");

    const parsed = parseLabTransferParams(new URLSearchParams(query));
    expect(parsed).not.toBeNull();
    expect(parsed?.parameters).toEqual(params);
    expect(parsed?.environment).toBe("mars");
    expect(parsed?.source).toBe("scan");

    const loaded = projectileLabReducer(
      { ...INITIAL_PROJECTILE_LAB_STATE, status: "paused", elapsedTime: 2.5 },
      {
        type: "LOAD_EXPERIMENT",
        parameters: parsed!.parameters,
        environment: parsed!.environment,
      }
    );
    expect(loaded.status).toBe("ready");
    expect(loaded.elapsedTime).toBe(0);
    expect(loaded.parameters).toEqual(params);
    expect(loaded.environment).toBe("mars");
  });

  it("rejects malformed or out-of-bounds URL parameters safely", () => {
    expect(parseLabTransferParams(new URLSearchParams(""))).toBeNull();
    expect(parseLabTransferParams(new URLSearchParams("v=abc&angle=45&h=0&g=9.81&m=1"))).toBeNull();
    expect(parseLabTransferParams(new URLSearchParams("v=999&angle=45&h=0&g=9.81&m=1"))).toBeNull();
    expect(parseLabTransferParams(new URLSearchParams("v=20&angle=45&h=0&g=0&m=1"))).toBeNull();
  });

  it("preserves custom gravity on transfer", () => {
    const customParams = { ...DEFAULT_PROJECTILE_PARAMETERS, gravity: 11.2 };
    const parsed = parseLabTransferParams(
      new URLSearchParams(buildLabTransferQuery(customParams, "scan"))
    );
    expect(parsed?.environment).toBe("custom");
    expect(parsed?.parameters.gravity).toBe(11.2);
  });
});

describe("Group F — Server JPEG validation, rate limiting & mocked Gemini", () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
  });

  it("parses valid JPEG SOF0 dimensions and rejects invalid/small/large images", () => {
    const valid = makeMinimalJpegHeader(1400, 1000);
    expect(parseJpegDimensions(valid)).toEqual({ width: 1400, height: 1000 });
    expect(validateServerJpegImage(valid, "image/jpeg").success).toBe(true);

    expect(validateServerJpegImage(valid, "image/png").success).toBe(false);
    expect(validateServerJpegImage(new Uint8Array([]), "image/jpeg").success).toBe(false);
    expect(validateServerJpegImage(new Uint8Array([1, 2, 3, 4]), "image/jpeg").success).toBe(false);

    const tiny = makeMinimalJpegHeader(100, 100);
    expect(validateServerJpegImage(tiny, "image/jpeg").success).toBe(false);

    const huge = makeMinimalJpegHeader(2000, 1200);
    expect(validateServerJpegImage(huge, "image/jpeg").success).toBe(false);
  });

  it("enforces sliding-window rate limits with retryAfterSeconds", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("client-a", 1000 + i * 100).allowed).toBe(true);
    }
    const blocked = checkRateLimit("client-a", 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different client remains allowed
    expect(checkRateLimit("client-b", 2000).allowed).toBe(true);
  });

  it("handles mocked Gemini success, malformed JSON, and timeouts", async () => {
    const dummyInput = {
      imageBytes: makeMinimalJpegHeader(800, 600),
      mimeType: "image/jpeg" as const,
    };

    const validJson = JSON.stringify({
      classification: "projectile",
      parameters: {
        initialVelocity: { value: 72, unit: "km/h", status: "detected", evidence: "72 km/h" },
        launchAngle: { value: 45, unit: "°", status: "detected", evidence: "45°" },
        initialHeight: { value: 0, unit: "m", status: "detected", evidence: "0 m" },
        gravity: { value: null, unit: null, status: "missing", evidence: null },
        mass: { value: null, unit: null, status: "missing", evidence: null },
      },
      environment: "unknown",
      warnings: [],
      summary: "Level projectile.",
    });

    const result = await analyzeDiagram(dummyInput, async () => validJson);
    expect(result.parameters.initialVelocity.value).toBeCloseTo(20, 10);
    expect(result.parameters.initialVelocity.converted).toBe(true);
    expect(result.parameters.gravity.source).toBe("suggested");

    await expect(
      analyzeDiagram(dummyInput, async () => "not-json")
    ).rejects.toThrow(DiagramAnalysisError);

    await expect(
      analyzeDiagram(
        dummyInput,
        async (_input, signal) =>
          new Promise<string>((_resolve, reject) => {
            signal.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError"))
            );
          }),
        20
      )
    ).rejects.toMatchObject({ code: "TIMEOUT" });
  });
});
