import { SCANNER_LIMITS, SUPPORTED_IMAGE_MIME_TYPES } from "./constants";
import type {
  Dimensions,
  ScannerValidationResult,
  SupportedImageMimeType,
} from "./types";

const SUPPORTED_SET = new Set<string>(SUPPORTED_IMAGE_MIME_TYPES);

export interface FileLike {
  readonly size: number;
  readonly type: string;
  readonly name?: string;
}

function isHeicLike(type: string, name: string): boolean {
  const lowerType = type.toLowerCase();
  const lowerName = name.toLowerCase();
  return (
    lowerType === "image/heic" ||
    lowerType === "image/heif" ||
    lowerName.endsWith(".heic") ||
    lowerName.endsWith(".heif")
  );
}

function isSvgLike(type: string, name: string): boolean {
  const lowerType = type.toLowerCase();
  const lowerName = name.toLowerCase();
  return lowerType === "image/svg+xml" || lowerName.endsWith(".svg");
}

/**
 * Validates an uploaded/pasted/captured image file against size and format rules.
 * Does not trust filename extensions alone.
 */
export function validateImageFile(
  file: unknown
): ScannerValidationResult<SupportedImageMimeType> {
  if (typeof file !== "object" || file === null) {
    return {
      success: false,
      error: {
        code: "missing-file",
        message: "No image file was provided.",
      },
    };
  }

  const candidate = file as Partial<FileLike>;
  if (typeof candidate.size !== "number" || typeof candidate.type !== "string") {
    return {
      success: false,
      error: {
        code: "missing-file",
        message: "This item could not be read as an image file.",
      },
    };
  }

  const name = typeof candidate.name === "string" ? candidate.name : "";
  const mime = candidate.type.toLowerCase().trim();

  if (candidate.size <= 0) {
    return {
      success: false,
      error: {
        code: "empty-file",
        message: "This file is empty. Please choose a valid JPEG, PNG, or WebP image.",
      },
    };
  }

  if (isSvgLike(mime, name)) {
    return {
      success: false,
      error: {
        code: "svg-unsupported",
        message: "SVG uploads are not supported. Please upload a JPEG, PNG, or WebP photo.",
      },
    };
  }

  if (isHeicLike(mime, name)) {
    return {
      success: false,
      error: {
        code: "heic-unsupported",
        message:
          "HEIC/HEIF photos are not directly supported. Please export or convert the photo to JPEG, PNG, or WebP and try again.",
      },
    };
  }

  if (!SUPPORTED_SET.has(mime)) {
    return {
      success: false,
      error: {
        code: "unsupported-format",
        message: "Please upload a JPEG, PNG, or WebP image.",
      },
    };
  }

  if (candidate.size > SCANNER_LIMITS.maxFileSizeBytes) {
    return {
      success: false,
      error: {
        code: "file-too-large",
        message: "This image is larger than 10 MB. Choose a smaller image.",
      },
    };
  }

  return {
    success: true,
    data: mime as SupportedImageMimeType,
  };
}

/**
 * Validates decoded source image dimensions before allocating large Canvas buffers.
 */
export function validateSourceDimensions(
  width: number,
  height: number
): ScannerValidationResult<Dimensions> {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      success: false,
      error: {
        code: "invalid-dimensions",
        message: "This file could not be opened as an image.",
      },
    };
  }

  const w = Math.floor(width);
  const h = Math.floor(height);

  if (w < SCANNER_LIMITS.minDimensionPx || h < SCANNER_LIMITS.minDimensionPx) {
    return {
      success: false,
      error: {
        code: "too-small",
        message:
          "This image is too small to read clearly. Try a higher-resolution photo (at least 200 × 200 px).",
      },
    };
  }

  if (w * h > SCANNER_LIMITS.maxSourcePixels) {
    return {
      success: false,
      error: {
        code: "too-many-pixels",
        message:
          "This image exceeds the 24 megapixel limit. Please resize or crop it before uploading.",
      },
    };
  }

  return {
    success: true,
    data: { width: w, height: h },
  };
}

/**
 * Formats byte counts concisely for UI metadata display.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
