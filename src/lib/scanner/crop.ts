import { SCANNER_LIMITS } from "./constants";
import type {
  Dimensions,
  NormalizedCropRect,
  PixelRect,
  RotationDegrees,
} from "./types";

const VALID_ROTATIONS: readonly RotationDegrees[] = [0, 90, 180, 270];

/**
 * Normalizes any integer multiple of 90° into `[0, 90, 180, 270]`.
 * Falls back to `0` for non-finite or non-quarter-turn inputs.
 */
export function normalizeRotation(degrees: number): RotationDegrees {
  if (!Number.isFinite(degrees)) return 0;
  const mod = ((Math.round(degrees / 90) * 90) % 360 + 360) % 360;
  if (VALID_ROTATIONS.includes(mod as RotationDegrees)) {
    return mod as RotationDegrees;
  }
  return 0;
}

export function rotateClockwise(current: RotationDegrees): RotationDegrees {
  return normalizeRotation(current + 90);
}

export function rotateCounterClockwise(current: RotationDegrees): RotationDegrees {
  return normalizeRotation(current - 90);
}

/**
 * Returns effective image dimensions after applying a quarter-turn rotation.
 */
export function applyRotationToDimensions(
  dimensions: Dimensions,
  rotation: RotationDegrees
): Dimensions {
  const safeRot = normalizeRotation(rotation);
  if (safeRot === 90 || safeRot === 270) {
    return {
      width: dimensions.height,
      height: dimensions.width,
    };
  }
  return {
    width: dimensions.width,
    height: dimensions.height,
  };
}

/**
 * Computes output dimensions resized to fit within `maxSide` without upscaling.
 */
export function calculateOutputDimensions(
  width: number,
  height: number,
  maxSide: number = SCANNER_LIMITS.maxOutputSidePx
): Dimensions {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError(`Invalid dimensions: ${String(width)} × ${String(height)}`);
  }

  const longest = Math.max(width, height);
  if (longest <= maxSide) {
    return {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
    };
  }

  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Clamps a normalized crop rectangle into `[0, 1]` while enforcing minimum size.
 */
export function clampNormalizedCrop(
  rect: NormalizedCropRect,
  minSize: number = SCANNER_LIMITS.minNormalizedCropSize
): NormalizedCropRect {
  const safeMin = Math.min(Math.max(minSize, 0.02), 1);

  const rawW = Number.isFinite(rect.width) ? rect.width : 1;
  const rawH = Number.isFinite(rect.height) ? rect.height : 1;
  const width = Math.min(Math.max(rawW, safeMin), 1);
  const height = Math.min(Math.max(rawH, safeMin), 1);

  const rawX = Number.isFinite(rect.x) ? rect.x : 0;
  const rawY = Number.isFinite(rect.y) ? rect.y : 0;
  const x = Math.min(Math.max(rawX, 0), 1 - width);
  const y = Math.min(Math.max(rawY, 0), 1 - height);

  return { x, y, width, height };
}

/**
 * Converts a normalized `[0, 1]` crop rectangle into integer pixel coordinates
 * on an image of the given rotated dimensions.
 */
export function normalizedCropToPixels(
  crop: NormalizedCropRect,
  imageDimensions: Dimensions
): PixelRect {
  const safe = clampNormalizedCrop(crop, 0.01);
  const imgW = Math.max(1, Math.floor(imageDimensions.width));
  const imgH = Math.max(1, Math.floor(imageDimensions.height));

  const x = Math.min(imgW - 1, Math.max(0, Math.round(safe.x * imgW)));
  const y = Math.min(imgH - 1, Math.max(0, Math.round(safe.y * imgH)));
  const width = Math.min(imgW - x, Math.max(1, Math.round(safe.width * imgW)));
  const height = Math.min(imgH - y, Math.max(1, Math.round(safe.height * imgH)));

  return { x, y, width, height };
}

/**
 * Computes the rendered image rectangle inside a letterboxed `object-contain` box.
 */
export function computeContainedRect(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number
): PixelRect {
  if (
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    return { x: 0, y: 0, width: Math.max(0, containerWidth), height: Math.max(0, containerHeight) };
  }

  const containerAspect = containerWidth / containerHeight;
  const imageAspect = imageWidth / imageHeight;

  let width: number;
  let height: number;
  if (imageAspect > containerAspect) {
    width = containerWidth;
    height = containerWidth / imageAspect;
  } else {
    height = containerHeight;
    width = containerHeight * imageAspect;
  }

  return {
    x: (containerWidth - width) / 2,
    y: (containerHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Maps a screen-space crop rectangle inside a letterboxed container to a
 * clamped normalized crop rectangle on the displayed image.
 */
export function screenRectToNormalizedCrop(
  screenRect: PixelRect,
  containedRect: PixelRect
): NormalizedCropRect {
  if (containedRect.width <= 0 || containedRect.height <= 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }

  return clampNormalizedCrop({
    x: (screenRect.x - containedRect.x) / containedRect.width,
    y: (screenRect.y - containedRect.y) / containedRect.height,
    width: screenRect.width / containedRect.width,
    height: screenRect.height / containedRect.height,
  });
}
