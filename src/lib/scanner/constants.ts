export const SUPPORTED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const SCANNER_LIMITS = {
  /** Maximum original uploaded file size in bytes (10 MB). */
  maxFileSizeBytes: 10 * 1024 * 1024,
  /** Minimum usable source dimension per side (px). */
  minDimensionPx: 200,
  /** Maximum decoded source resolution (24 megapixels). */
  maxSourcePixels: 24_000_000,
  /** Maximum longest side after preparation resize (px). */
  maxOutputSidePx: 1600,
  /** Initial JPEG encoding quality. */
  initialJpegQuality: 0.88,
  /** Minimum JPEG quality used during bounded compression backoff. */
  minJpegQuality: 0.56,
  /** Quality decrement per bounded compression retry. */
  qualityStep: 0.08,
  /** Target maximum prepared output size in bytes (1.5 MB). */
  targetOutputSizeBytes: 1.5 * 1024 * 1024,
  /** Minimum crop size as a fraction of the image axis (8%). */
  minNormalizedCropSize: 0.08,
} as const;

export const ACCEPT_ATTRIBUTE = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
