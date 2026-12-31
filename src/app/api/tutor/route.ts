import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { askTutorWithDiagnostics } from "@/lib/ai/ask-tutor";
import { TutorServiceError } from "@/lib/tutor/errors";
import { TUTOR_LIMITS, tutorRequestSchema } from "@/lib/tutor/schemas";
import type { TutorApiResponse } from "@/lib/tutor/types";
import { checkRateLimit, extractClientKey } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 35;

const TUTOR_RATE_LIMIT_MAX = 12;
const TUTOR_RATE_LIMIT_WINDOW_MS = 60_000;

function jsonNoStore(
  body: TutorApiResponse,
  status: number,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function logDiagnostics(payload: {
  requestId: string;
  lab: string;
  providerMs: number;
  validationMs: number;
  totalMs: number;
  hasExperiment: boolean;
  finishReason?: string;
  groundedCount?: number;
  unitContradictions?: number;
  upstreamStatus?: number;
  outcome: string;
}) {
  if (process.env.NODE_ENV !== "production") {
    console.info("[api/tutor]", JSON.stringify(payload));
  }
}

export async function POST(request: Request) {
  const requestStart = Date.now();
  const requestId = crypto.randomUUID().slice(0, 8);

  const clientKey = `tutor:${extractClientKey(request.headers)}`;
  const limit = checkRateLimit(
    clientKey,
    Date.now(),
    TUTOR_RATE_LIMIT_MAX,
    TUTOR_RATE_LIMIT_WINDOW_MS
  );
  if (!limit.allowed) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "You've asked several questions quickly. Please wait a moment and try again.",
          retryable: true,
          retryAfterSeconds: limit.retryAfterSeconds,
        },
      },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > TUTOR_LIMITS.maxBodyBytes) {
      return jsonNoStore(
        {
          success: false,
          error: {
            code: "REQUEST_TOO_LARGE",
            message: "Your question payload is too large. Please shorten your message.",
            retryable: false,
          },
        },
        413
      );
    }
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Could not read the request body.",
          retryable: false,
        },
      },
      400
    );
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > TUTOR_LIMITS.maxBodyBytes) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "REQUEST_TOO_LARGE",
          message: "Your question payload is too large. Please shorten your message.",
          retryable: false,
        },
      },
      413
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBodyText);
  } catch {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
          retryable: false,
        },
      },
      400
    );
  }

  const parsed = tutorRequestSchema.safeParse(jsonBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_REQUEST",
          message: firstIssue?.message || "Invalid tutor request parameters.",
          retryable: false,
        },
      },
      400
    );
  }

  try {
    const { answer, diagnostics } = await askTutorWithDiagnostics(parsed.data, request.signal);
    logDiagnostics({
      requestId,
      lab: diagnostics.lab,
      providerMs: diagnostics.providerMs,
      validationMs: diagnostics.validationMs,
      totalMs: Date.now() - requestStart,
      hasExperiment: diagnostics.hasExperiment,
      finishReason: diagnostics.finishReason,
      groundedCount: diagnostics.groundedCount,
      unitContradictions: diagnostics.unitContradictions,
      outcome: "OK",
    });
    return jsonNoStore({ success: true, result: answer }, 200);
  } catch (err) {
    if (err instanceof TutorServiceError) {
      logDiagnostics({
        requestId,
        lab: parsed.data.context.lab,
        providerMs: 0,
        validationMs: 0,
        totalMs: Date.now() - requestStart,
        hasExperiment: false,
        upstreamStatus: err.upstreamStatus,
        outcome: err.code,
      });
      return jsonNoStore(
        {
          success: false,
          error: {
            code: err.code,
            message: err.message,
            retryable: err.retryable,
            retryAfterSeconds: err.retryAfterSeconds,
          },
        },
        err.status === 499 ? 499 : err.status,
        err.retryAfterSeconds ? { "Retry-After": String(err.retryAfterSeconds) } : undefined
      );
    }

    logDiagnostics({
      requestId,
      lab: parsed.data.context.lab,
      providerMs: 0,
      validationMs: 0,
      totalMs: Date.now() - requestStart,
      hasExperiment: false,
      outcome: "INTERNAL_ERROR",
    });
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred while contacting the AI tutor.",
          retryable: true,
        },
      },
      500
    );
  }
}
