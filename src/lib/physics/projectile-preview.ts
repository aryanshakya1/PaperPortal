export interface ProjectileParams {
  /** Initial launch speed in metres per second (m/s). */
  velocity: number;
  /** Launch angle above horizontal in degrees. */
  angleDeg: number;
  /** Gravitational acceleration magnitude in m/s². Defaults to Earth standard gravity. */
  gravity?: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ProjectileMetrics {
  /** Horizontal distance travelled until returning to y = 0 (m). */
  range: number;
  /** Peak vertical elevation above launch origin (m). */
  maxHeight: number;
  /** Total elapsed time until landing at y = 0 (s). */
  flightTime: number;
  /** Horizontal velocity component (m/s). */
  vx: number;
  /** Initial vertical velocity component (m/s). */
  vy: number;
  /** Time at which peak elevation is reached (s). */
  timeToApex: number;
}

export const PROJECTILE_DEFAULTS = {
  velocity: 20,
  angleDeg: 45,
  gravity: 9.81,
  initialHeight: 0,
} as const;

export const PROJECTILE_LIMITS = {
  minVelocity: 5,
  maxVelocity: 35,
  stepVelocity: 1,
  minAngleDeg: 10,
  maxAngleDeg: 80,
  stepAngleDeg: 1,
} as const;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateProjectileMetrics({
  velocity,
  angleDeg,
  gravity = PROJECTILE_DEFAULTS.gravity,
}: ProjectileParams): ProjectileMetrics {
  const safeV = clamp(velocity, PROJECTILE_LIMITS.minVelocity, PROJECTILE_LIMITS.maxVelocity);
  const safeAngle = clamp(angleDeg, PROJECTILE_LIMITS.minAngleDeg, PROJECTILE_LIMITS.maxAngleDeg);
  const safeG = gravity > 0 ? gravity : PROJECTILE_DEFAULTS.gravity;

  const theta = degreesToRadians(safeAngle);
  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);

  const vx = safeV * cosTheta;
  const vy = safeV * sinTheta;
  const flightTime = (2 * safeV * sinTheta) / safeG;
  const range = (safeV * safeV * Math.sin(2 * theta)) / safeG;
  const maxHeight = (safeV * safeV * sinTheta * sinTheta) / (2 * safeG);
  const timeToApex = flightTime / 2;

  return {
    range,
    maxHeight,
    flightTime,
    vx,
    vy,
    timeToApex,
  };
}

export function getProjectilePositionAtTime(
  params: ProjectileParams,
  elapsedSeconds: number
): Point2D {
  const safeV = clamp(
    params.velocity,
    PROJECTILE_LIMITS.minVelocity,
    PROJECTILE_LIMITS.maxVelocity
  );
  const safeAngle = clamp(
    params.angleDeg,
    PROJECTILE_LIMITS.minAngleDeg,
    PROJECTILE_LIMITS.maxAngleDeg
  );
  const safeG =
    params.gravity && params.gravity > 0 ? params.gravity : PROJECTILE_DEFAULTS.gravity;

  const theta = degreesToRadians(safeAngle);
  const flightTime = (2 * safeV * Math.sin(theta)) / safeG;
  const t = clamp(elapsedSeconds, 0, flightTime);

  const x = safeV * Math.cos(theta) * t;
  const rawY = safeV * Math.sin(theta) * t - 0.5 * safeG * t * t;

  return {
    x: Math.max(0, x),
    y: Math.max(0, rawY),
  };
}

export function sampleTrajectory(
  params: ProjectileParams,
  segments = 72,
  maxTime?: number
): Point2D[] {
  const safeSegments = Math.max(2, Math.floor(segments));
  const metrics = calculateProjectileMetrics(params);
  const endTime = maxTime === undefined ? metrics.flightTime : clamp(maxTime, 0, metrics.flightTime);

  const points: Point2D[] = [];
  for (let i = 0; i <= safeSegments; i++) {
    const t = (endTime * i) / safeSegments;
    points.push(getProjectilePositionAtTime(params, t));
  }
  return points;
}

/**
 * Computes a clean axis maximum so grid lines land on readable scientific intervals.
 */
export function getNiceAxisMax(value: number): number {
  if (value <= 0 || !Number.isFinite(value)) return 10;
  const roughStep = value / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;

  let niceNormalized: number;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  return niceNormalized * magnitude * 4;
}
