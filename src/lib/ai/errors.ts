export class DiagramAnalysisError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    retryable: boolean;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = "DiagramAnalysisError";
    this.status = options.status;
    this.code = options.code;
    this.retryable = options.retryable;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

/**
 * Converts unknown provider/network failures into safe, student-friendly errors
 * without leaking API keys, raw provider payloads, or internal stack traces.
 */
export function mapProviderError(err: unknown): DiagramAnalysisError {
  if (err instanceof DiagramAnalysisError) {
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
    return new DiagramAnalysisError({
      status: 504,
      code: "TIMEOUT",
      message: "Analysis took too long and timed out. Please try again.",
      retryable: true,
    });
  }

  if (statusVal === 429 || rawMsg.includes("quota") || rawMsg.includes("rate limit") || rawMsg.includes("resource_exhausted")) {
    return new DiagramAnalysisError({
      status: 429,
      code: "PROVIDER_QUOTA",
      message: "The recognition service is temporarily busy or out of quota. Please try again shortly.",
      retryable: true,
      retryAfterSeconds: 15,
    });
  }

  if (
    statusVal === 401 ||
    statusVal === 403 ||
    rawMsg.includes("api key") ||
    rawMsg.includes("permission_denied") ||
    rawMsg.includes("unauthenticated")
  ) {
    return new DiagramAnalysisError({
      status: 500,
      code: "PROVIDER_AUTH",
      message: "Diagram recognition is not configured properly on the server.",
      retryable: false,
    });
  }

  if (statusVal === 404 || (rawMsg.includes("model") && rawMsg.includes("not found"))) {
    return new DiagramAnalysisError({
      status: 500,
      code: "MODEL_UNAVAILABLE",
      message: "The configured recognition model is currently unavailable.",
      retryable: false,
    });
  }

  return new DiagramAnalysisError({
    status: 502,
    code: "PROVIDER_ERROR",
    message: "We couldn't analyze this diagram right now. Please try again.",
    retryable: true,
  });
}
