import { NextResponse } from "next/server";
import { analyzeDiagram } from "@/lib/ai/analyze-diagram";
import { DiagramAnalysisError } from "@/lib/ai/errors";
import {
  SERVER_IMAGE_LIMITS,
  validateServerJpegImage,
} from "@/lib/server/image-validation";
import { checkRateLimit, extractClientKey } from "@/lib/server/rate-limit";
import type { AnalyzeResponse } from "@/lib/recognition/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

function jsonNoStore(body: AnalyzeResponse, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export async function POST(request: Request) {
  // Best-effort rate limit (instance-local in-memory safeguard).
  const clientKey = extractClientKey(request.headers);
  const limit = checkRateLimit(clientKey);
  if (!limit.allowed) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Too many analysis requests. Please wait a moment and try again.",
          retryable: true,
          retryAfterSeconds: limit.retryAfterSeconds,
        },
      },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  // Reject obviously oversized bodies before parsing multipart payload.
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    const maxBodyBytes =
      SERVER_IMAGE_LIMITS.maxBytes + SERVER_IMAGE_LIMITS.maxRequestOverheadBytes;
    if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
      return jsonNoStore(
        {
          success: false,
          error: {
            code: "REQUEST_TOO_LARGE",
            message: "Prepared image exceeds the 2 MB server limit.",
            retryable: false,
          },
        },
        413
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Request must be multipart/form-data containing one prepared JPEG image.",
          retryable: false,
        },
      },
      400
    );
  }

  const imageEntries = formData.getAll("image");
  if (imageEntries.length === 0) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "MISSING_IMAGE",
          message: "No diagram image was provided for analysis.",
          retryable: false,
        },
      },
      400
    );
  }

  if (imageEntries.length > 1) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "MULTIPLE_IMAGES",
          message: "Please submit only one image per analysis request.",
          retryable: false,
        },
      },
      400
    );
  }

  const entry = imageEntries[0];
  if (!(entry instanceof File)) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_IMAGE",
          message: "Submitted image field must be a file.",
          retryable: false,
        },
      },
      400
    );
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await entry.arrayBuffer());
  } catch {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INVALID_IMAGE",
          message: "Could not read the submitted image bytes.",
          retryable: false,
        },
      },
      400
    );
  }

  const validation = validateServerJpegImage(bytes, entry.type);
  if (!validation.success) {
    return jsonNoStore(
      {
        success: false,
        error: {
          code: validation.code,
          message: validation.message,
          retryable: false,
        },
      },
      validation.status
    );
  }

  try {
    const result = await analyzeDiagram({
      imageBytes: bytes,
      mimeType: "image/jpeg",
    });

    return jsonNoStore({ success: true, result }, 200);
  } catch (err) {
    if (err instanceof DiagramAnalysisError) {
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
        err.status,
        err.retryAfterSeconds ? { "Retry-After": String(err.retryAfterSeconds) } : undefined
      );
    }

    return jsonNoStore(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred while analyzing the diagram.",
          retryable: true,
        },
      },
      500
    );
  }
}
