export class TutorServiceError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
  readonly upstreamStatus?: number;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    retryable: boolean;
    retryAfterSeconds?: number;
    upstreamStatus?: number;
  }) {
    super(options.message);
    this.name = "TutorServiceError";
    this.status = options.status;
    this.code = options.code;
    this.retryable = options.retryable;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.upstreamStatus = options.upstreamStatus;
  }
}

/**
 * Converts unknown provider/network failures into safe, student-friendly errors
 * without leaking API keys, raw provider payloads, or internal stack traces.
 */
export function mapTutorProviderError(err: unknown): TutorServiceError {
  if (err instanceof TutorServiceError) {
    return err;
  }

  const rawMsg =
    typeof err === "object" && err !== null && "message" in err
      ? String((err as { message: unknown }).message).toLowerCase()
      : "";
  const statusVal =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status: unknown }).status)
      : NaN;

  if (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    (err as { name: unknown }).name === "AbortError"
  ) {
    return new TutorServiceError({
      status: 504,
      code: "PROVIDER_TIMEOUT",
      message: "PaperPortal took too long to answer. Please try again.",
      retryable: true,
    });
  }

  if (
    statusVal === 429 ||
    rawMsg.includes("quota") ||
    rawMsg.includes("rate limit") ||
    rawMsg.includes("resource_exhausted")
  ) {
    return new TutorServiceError({
      status: 429,
      code: "RATE_LIMITED",
      message: "The tutor is receiving too many requests. Please try again shortly.",
      retryable: true,
      retryAfterSeconds: 15,
      upstreamStatus: Number.isFinite(statusVal) ? statusVal : undefined,
    });
  }

  if (
    statusVal === 401 ||
    statusVal === 403 ||
    rawMsg.includes("api key") ||
    rawMsg.includes("permission_denied") ||
    rawMsg.includes("unauthenticated")
  ) {
    return new TutorServiceError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "The AI tutor is not configured properly on this server.",
      retryable: false,
      upstreamStatus: Number.isFinite(statusVal) ? statusVal : undefined,
    });
  }

  if (statusVal === 404 || (rawMsg.includes("model") && rawMsg.includes("not found"))) {
    return new TutorServiceError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "The configured tutor model is currently unavailable.",
      retryable: false,
      upstreamStatus: Number.isFinite(statusVal) ? statusVal : undefined,
    });
  }

  return new TutorServiceError({
    status: 502,
    code: "PROVIDER_UNAVAILABLE",
    message: "The tutor is temporarily unavailable. Your experiment is still available.",
    retryable: true,
    upstreamStatus: Number.isFinite(statusVal) ? statusVal : undefined,
  });
}
