import { beforeEach, describe, expect, it, vi } from "vitest";
import { mapTutorProviderError } from "@/lib/tutor/errors";
import { rawTutorModelResponseSchema, tutorRequestSchema } from "@/lib/tutor/schemas";
import { resetRateLimitStoreForTests } from "@/lib/server/rate-limit";

vi.mock("@/lib/ai/ask-tutor", () => ({
  askTutorWithDiagnostics: vi.fn(),
}));

import { askTutorWithDiagnostics } from "@/lib/ai/ask-tutor";
import { POST } from "@/app/api/tutor/route";

const VALID_CONTEXT = {
  lab: "projectile" as const,
  workspace: "simulation" as const,
  environment: "earth",
  elapsedTime: 0,
  playbackStatus: "ready",
  activeDiscovery: null,
  parameters: {
    initialVelocity: 20,
    launchAngle: 45,
    initialHeight: 0,
    gravity: 9.81,
    mass: 1,
  },
};

function makeJsonRequest(body: unknown, headers?: Record<string, string>) {
  return new Request("http://localhost:3000/api/tutor", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-real-ip": "10.0.0.1",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("tutor schemas and /api/tutor route", () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
    vi.clearAllMocks();
  });

  it("rejects empty and oversized questions", () => {
    expect(tutorRequestSchema.safeParse({ question: "   ", context: VALID_CONTEXT }).success).toBe(
      false
    );
    expect(
      tutorRequestSchema.safeParse({ question: "a".repeat(1600), context: VALID_CONTEXT }).success
    ).toBe(false);
  });

  it("rejects unknown lab discriminator and excessive history", () => {
    expect(
      tutorRequestSchema.safeParse({
        question: "Explain this",
        context: { ...VALID_CONTEXT, lab: "quantum" },
      }).success
    ).toBe(false);

    expect(
      tutorRequestSchema.safeParse({
        question: "Explain this",
        context: VALID_CONTEXT,
        history: Array.from({ length: 7 }, () => ({ role: "user", content: "hi" })),
      }).success
    ).toBe(false);
  });

  it("validates structured model response format", () => {
    const valid = rawTutorModelResponseSchema.safeParse({
      answer: "On Earth, the horizontal range is 40.77 m because air resistance is ignored.",
      equations: [{ label: "Range", latex: "R = \\frac{v_0^2 \\sin(2\\theta)}{g}" }],
      experiment: null,
      followUpQuestions: ["What happens on the Moon?"],
    });
    expect(valid.success).toBe(true);

    const invalid = rawTutorModelResponseSchema.safeParse({
      answer: "",
      equations: [],
    });
    expect(invalid.success).toBe(false);
  });

  it("maps provider errors safely without leaking secrets", () => {
    const quota = mapTutorProviderError({ status: 429, message: "RESOURCE_EXHAUSTED key=secret" });
    expect(quota.status).toBe(429);
    expect(quota.message).not.toContain("secret");

    const auth = mapTutorProviderError({ status: 403, message: "API key invalid AIza123" });
    expect(auth.code).toBe("CONFIGURATION_ERROR");
    expect(auth.message).not.toContain("AIza123");

    const timeout = mapTutorProviderError({ name: "AbortError", message: "aborted" });
    expect(timeout.status).toBe(504);
    expect(timeout.code).toBe("PROVIDER_TIMEOUT");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await POST(makeJsonRequest("{invalid"));
    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns 413 for oversized payloads", async () => {
    const huge = JSON.stringify({
      question: "a".repeat(34_000),
      context: VALID_CONTEXT,
    });
    const res = await POST(makeJsonRequest(huge));
    expect(res.status).toBe(413);
  });

  it("returns 200 with validated payload on success", async () => {
    vi.mocked(askTutorWithDiagnostics).mockResolvedValueOnce({
      answer: {
        answer: "At the apex, vertical velocity is zero because gravity decelerates the projectile.",
        equations: [{ label: "Vertical velocity", latex: "v_y(t) = v_{0y} - gt" }],
        experiment: null,
        followUpQuestions: ["Does horizontal velocity change?"],
      },
      diagnostics: {
        providerMs: 420,
        validationMs: 2,
        lab: "projectile",
        hasExperiment: false,
        groundedCount: 0,
        unitContradictions: 0,
      },
    });

    const res = await POST(
      makeJsonRequest({ question: "Why is vy zero at apex?", context: VALID_CONTEXT })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.result.answer).toContain("apex");
  });

  it("enforces per-client rate limiting", async () => {
    vi.mocked(askTutorWithDiagnostics).mockResolvedValue({
      answer: {
        answer: "Test response.",
        equations: [],
        experiment: null,
        followUpQuestions: [],
      },
      diagnostics: {
        providerMs: 10,
        validationMs: 1,
        lab: "projectile",
        hasExperiment: false,
        groundedCount: 0,
        unitContradictions: 0,
      },
    });

    let lastStatus = 200;
    for (let i = 0; i < 13; i += 1) {
      const res = await POST(
        makeJsonRequest(
          { question: "Question " + i, context: VALID_CONTEXT },
          { "x-real-ip": "10.0.0.99" }
        )
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
