export type SupportedImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export type ScanSource = "upload" | "camera" | "clipboard" | "sample";

export type ScannerMode = "upload" | "camera";

export type ScannerStatus =
  | "idle"
  | "requesting-camera"
  | "camera-active"
  | "decoding"
  | "editing"
  | "processing"
  | "prepared"
  | "error";

export type RotationDegrees = 0 | 90 | 180 | 270;

/**
 * Normalized crop rectangle in `[0, 1]` relative to the *rotated* image.
 */
export interface NormalizedCropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PixelRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Dimensions {
  readonly width: number;
  readonly height: number;
}

export interface ImageEditState {
  readonly rotation: RotationDegrees;
  readonly crop: NormalizedCropRect;
  readonly enhanced: boolean;
  readonly grayscale: boolean;
}

export interface SourceImageMetadata {
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly mimeType: string;
  readonly source: ScanSource;
  readonly originalFileName?: string;
}

/**
 * Clean handoff contract consumed by Phase 05 (Gemini multimodal diagram recognition).
 */
export interface PreparedSketch {
  readonly blob: Blob;
  readonly mimeType: "image/jpeg";
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly source: ScanSource;
  readonly originalFileName?: string;
}

export interface ScannerValidationError {
  readonly code:
    | "missing-file"
    | "empty-file"
    | "unsupported-format"
    | "heic-unsupported"
    | "svg-unsupported"
    | "file-too-large"
    | "invalid-dimensions"
    | "too-small"
    | "too-many-pixels"
    | "decode-failed";
  readonly message: string;
}

export type ScannerValidationResult<T> =
  | { readonly success: true; readonly data: T }
  | { readonly success: false; readonly error: ScannerValidationError };

export const FULL_CROP: NormalizedCropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
} as const;

export const DEFAULT_EDIT_STATE: ImageEditState = {
  rotation: 0,
  crop: FULL_CROP,
  enhanced: false,
  grayscale: false,
} as const;
