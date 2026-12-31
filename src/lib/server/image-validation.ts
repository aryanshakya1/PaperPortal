export const SERVER_IMAGE_LIMITS = {
  maxBytes: 2 * 1024 * 1024, // 2 MB prepared JPEG
  maxRequestOverheadBytes: 256 * 1024, // multipart boundary overhead
  minWidth: 200,
  minHeight: 200,
  maxWidth: 1600,
  maxHeight: 1600,
} as const;

export interface ServerImageValidationSuccess {
  readonly success: true;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly mimeType: "image/jpeg";
}

export interface ServerImageValidationFailure {
  readonly success: false;
  readonly status: number;
  readonly code: string;
  readonly message: string;
}

export type ServerImageValidationResult =
  | ServerImageValidationSuccess
  | ServerImageValidationFailure;

/**
 * Parses actual width & height from JPEG Start Of Frame (SOF) markers
 * without allocating a full decoded pixel buffer.
 */
export function parseJpegDimensions(
  bytes: Uint8Array
): { width: number; height: number } | null {
  // Verify JPEG Start Of Image (SOI) marker: FF D8 FF
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return null;
  }

  let offset = 2;
  const maxScanIterations = 512;
  let iterations = 0;

  while (offset + 4 < bytes.length && iterations < maxScanIterations) {
    iterations += 1;

    if (bytes[offset] !== 0xff) {
      return null;
    }

    // Skip fill bytes (FF FF ...)
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.length) return null;

    const marker = bytes[offset];
    offset += 1;

    // Standalone markers without length field (TEM, RST0..RST7)
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    // End of image / start of scan reached before finding SOF
    if (marker === 0xd9 || marker === 0xda) {
      return null;
    }

    if (offset + 2 > bytes.length) return null;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) {
      return null;
    }

    // Baseline / Extended / Progressive SOF markers (exclude DHT 0xC4, JPG 0xC8, DAC 0xCC)
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof) {
      if (segmentLength < 7 || offset + 7 > bytes.length) return null;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      if (width <= 0 || height <= 0) return null;
      return { width, height };
    }

    offset += segmentLength;
  }

  return null;
}

/**
 * Independently validates prepared JPEG bytes on the server.
 */
export function validateServerJpegImage(
  bytes: Uint8Array,
  declaredMimeType: string
): ServerImageValidationResult {
  if (declaredMimeType.toLowerCase().trim() !== "image/jpeg") {
    return {
      success: false,
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Prepared image must be a JPEG (image/jpeg).",
    };
  }

  if (bytes.byteLength <= 0) {
    return {
      success: false,
      status: 400,
      code: "EMPTY_IMAGE",
      message: "Submitted image file is empty.",
    };
  }

  if (bytes.byteLength > SERVER_IMAGE_LIMITS.maxBytes) {
    return {
      success: false,
      status: 413,
      code: "IMAGE_TOO_LARGE",
      message: "Prepared image exceeds the 2 MB server limit.",
    };
  }

  // Verify JPEG EOI or minimum valid SOF structure
  const dims = parseJpegDimensions(bytes);
  if (!dims) {
    return {
      success: false,
      status: 400,
      code: "INVALID_IMAGE",
      message: "Submitted file is not a valid or readable JPEG image.",
    };
  }

  if (
    dims.width < SERVER_IMAGE_LIMITS.minWidth ||
    dims.height < SERVER_IMAGE_LIMITS.minHeight
  ) {
    return {
      success: false,
      status: 400,
      code: "IMAGE_TOO_SMALL",
      message: `Image dimensions (${dims.width} × ${dims.height} px) are below the ${SERVER_IMAGE_LIMITS.minWidth} × ${SERVER_IMAGE_LIMITS.minHeight} px minimum. Try adjusting your crop.`,
    };
  }

  if (
    dims.width > SERVER_IMAGE_LIMITS.maxWidth ||
    dims.height > SERVER_IMAGE_LIMITS.maxHeight
  ) {
    return {
      success: false,
      status: 400,
      code: "IMAGE_TOO_LARGE_DIMENSIONS",
      message: `Image dimensions (${dims.width} × ${dims.height} px) exceed the ${SERVER_IMAGE_LIMITS.maxWidth} × ${SERVER_IMAGE_LIMITS.maxHeight} px limit.`,
    };
  }

  return {
    success: true,
    width: dims.width,
    height: dims.height,
    sizeBytes: bytes.byteLength,
    mimeType: "image/jpeg",
  };
}
