import type { ProjectileParameters, ProjectileSummary, Vector2D } from "@/lib/physics";

export interface PlotPadding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface ViewportOptions {
  /** Total viewport width in pixels/SVG user units. Must be > 0. */
  readonly width: number;
  /** Total viewport height in pixels/SVG user units. Must be > 0. */
  readonly height: number;
  /** Plot margins around the world coordinate frame. */
  readonly padding: PlotPadding;
  /** Fractional padding added around trajectory extents (default: 0.12 = 12%). */
  readonly headroomRatio?: number;
}

export interface ProjectileViewport {
  readonly width: number;
  readonly height: number;
  readonly padding: PlotPadding;
  readonly plotWidth: number;
  readonly plotHeight: number;
  /** World x value mapped to the left edge of the plot area (m). */
  readonly worldMinX: number;
  /** World x value mapped to the right edge of the plot area (m). */
  readonly worldMaxX: number;
  /** World y value mapped to the bottom edge of the plot area (m). */
  readonly worldMinY: number;
  /** World y value mapped to the top edge of the plot area (m). */
  readonly worldMaxY: number;
  /**
   * Uniform scale factor in pixels per metre (true-scale mode).
   * Horizontal and vertical axes always share this scale.
   */
  readonly pixelsPerMetre: number;
  /** Screen x coordinate of world (0, 0). */
  readonly originScreenX: number;
  /** Screen y coordinate of world (0, 0). */
  readonly originScreenY: number;
}

export interface NiceTicksResult {
  readonly step: number;
  readonly ticks: readonly number[];
}

const NICE_MULTIPLIERS = [1, 2, 2.5, 5, 10] as const;
const DEFAULT_HEADROOM_RATIO = 0.12;
const DEGENERATE_SPAN_METRES = 1;

function assertPositiveFinite(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number (received ${String(value)}).`);
  }
}

function assertNonNegativeFinite(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(
      `${name} must be a non-negative finite number (received ${String(value)}).`
    );
  }
}

/**
 * Computes a clean, readable tick step and tick list covering `[0, maxValue]`
 * using multiples of 1, 2, 2.5, 5, or 10 times a power of ten.
 */
export function computeNiceTicks(maxValue: number, targetTicks = 5): NiceTicksResult {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { step: 1, ticks: [0, 1] };
  }

  const safeTarget = Math.max(2, Math.floor(targetTicks));
  const roughStep = maxValue / (safeTarget - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;

  let multiplier: number = 10;
  for (const candidate of NICE_MULTIPLIERS) {
    if (normalized <= candidate) {
      multiplier = candidate;
      break;
    }
  }

  const step = multiplier * magnitude;
  const ticks: number[] = [];
  const count = Math.ceil(maxValue / step - 1e-9);

  for (let i = 0; i <= count; i++) {
    const raw = i * step;
    // Strip binary float artifacts like 0.30000000000000004
    const cleaned = Number(raw.toPrecision(10));
    if (cleaned <= maxValue + step * 1e-6) {
      ticks.push(Object.is(cleaned, -0) ? 0 : cleaned);
    }
  }

  if (ticks.length < 2) {
    ticks.push(Number(step.toPrecision(10)));
  }

  return { step, ticks };
}

/**
 * Formats a tick value with appropriate decimal precision for the given step size.
 */
export function formatTickValue(value: number, step: number): string {
  if (Math.abs(value) < 1e-9) return "0";
  if (!Number.isFinite(step) || step <= 0) return value.toFixed(1);
  if (step >= 1 && Number.isInteger(Number(value.toPrecision(10)))) {
    return Math.round(value).toString();
  }
  const log = -Math.log10(step);
  const magnitude = Math.pow(10, Math.floor(Math.log10(step)));
  const normalized = step / magnitude;
  const baseDecimals = Math.max(0, Math.ceil(log));
  // Ensure 2.5 * 10^n steps (e.g. 0.25, 0.025) retain their trailing digit.
  const decimals = Math.min(4, Math.abs(normalized - 2.5) < 1e-6 ? baseDecimals + 1 : baseDecimals);
  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
}

/**
 * Calculates a true-scale (equal pixels-per-metre) viewport fitting the launch
 * origin, landing point, initial height, and apex with configurable padding.
 */
export function calculateProjectileViewport(
  parameters: ProjectileParameters,
  summary: ProjectileSummary,
  options: ViewportOptions
): ProjectileViewport {
  assertPositiveFinite(options.width, "viewport width");
  assertPositiveFinite(options.height, "viewport height");
  assertNonNegativeFinite(options.padding.top, "padding.top");
  assertNonNegativeFinite(options.padding.right, "padding.right");
  assertNonNegativeFinite(options.padding.bottom, "padding.bottom");
  assertNonNegativeFinite(options.padding.left, "padding.left");

  const plotWidth = options.width - options.padding.left - options.padding.right;
  const plotHeight = options.height - options.padding.top - options.padding.bottom;

  if (plotWidth <= 0 || plotHeight <= 0) {
    throw new RangeError(
      `Viewport plot area must be positive (got ${plotWidth} x ${plotHeight}).`
    );
  }

  const headroomRatio = options.headroomRatio ?? DEFAULT_HEADROOM_RATIO;
  if (!Number.isFinite(headroomRatio) || headroomRatio < 0 || headroomRatio > 1) {
    throw new RangeError(
      `headroomRatio must be between 0 and 1 (received ${String(headroomRatio)}).`
    );
  }

  const rawMaxX = Math.max(0, summary.horizontalRange, summary.apex.x);
  const rawMaxY = Math.max(0, parameters.initialHeight, summary.maximumHeight, summary.apex.y);

  // Add proportional headroom without imposing inflated minimum floors.
  let requiredSpanX = rawMaxX > 0 ? rawMaxX * (1 + headroomRatio) : 0;
  let requiredSpanY = rawMaxY > 0 ? rawMaxY * (1 + headroomRatio) : 0;

  // Handle degenerate zero-range, zero-height, or zero-duration trajectories.
  if (requiredSpanX === 0 && requiredSpanY === 0) {
    requiredSpanX = DEGENERATE_SPAN_METRES;
    requiredSpanY = DEGENERATE_SPAN_METRES;
  } else if (requiredSpanX === 0) {
    // Vertical launch or free fall: provide balanced horizontal span at equal scale.
    requiredSpanX = requiredSpanY * (plotWidth / plotHeight) * 0.5;
  } else if (requiredSpanY === 0) {
    requiredSpanY = requiredSpanX * (plotHeight / plotWidth) * 0.5;
  }

  // True-scale fitting: choose the limiting scale so both axes share pixelsPerMetre.
  const scaleX = plotWidth / requiredSpanX;
  const scaleY = plotHeight / requiredSpanY;
  const pixelsPerMetre = Math.min(scaleX, scaleY);

  const worldMinX = 0;
  const worldMinY = 0;
  const worldMaxX = plotWidth / pixelsPerMetre;
  const worldMaxY = plotHeight / pixelsPerMetre;

  // Keep origin aligned at bottom-left of the plot area; center vertical-only flights horizontally.
  const isVerticalOnly = rawMaxX === 0;
  const originScreenX = isVerticalOnly
    ? options.padding.left + plotWidth / 2
    : options.padding.left;
  const originScreenY = options.height - options.padding.bottom;

  return {
    width: options.width,
    height: options.height,
    padding: options.padding,
    plotWidth,
    plotHeight,
    worldMinX: isVerticalOnly ? -worldMaxX / 2 : worldMinX,
    worldMaxX: isVerticalOnly ? worldMaxX / 2 : worldMaxX,
    worldMinY,
    worldMaxY,
    pixelsPerMetre,
    originScreenX,
    originScreenY,
  };
}

/**
 * Maps physical world coordinates (metres, +y up) to screen coordinates (px, +y down).
 */
export function worldToScreen(world: Vector2D, viewport: ProjectileViewport): Vector2D {
  return {
    x: viewport.originScreenX + world.x * viewport.pixelsPerMetre,
    y: viewport.originScreenY - world.y * viewport.pixelsPerMetre,
  };
}

/**
 * Maps screen coordinates (px, +y down) back to physical world coordinates (metres, +y up).
 */
export function screenToWorld(screen: Vector2D, viewport: ProjectileViewport): Vector2D {
  return {
    x: (screen.x - viewport.originScreenX) / viewport.pixelsPerMetre,
    y: (viewport.originScreenY - screen.y) / viewport.pixelsPerMetre,
  };
}
