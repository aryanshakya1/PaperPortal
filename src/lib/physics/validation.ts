import { PROJECTILE_BOUNDS, TRAJECTORY_LIMITS } from "./constants";
import type { ProjectileParameters, ValidationError, ValidationResult } from "./types";

type NumericFieldKey = keyof ProjectileParameters;

function validateNumericField(
  record: Record<string, unknown>,
  field: NumericFieldKey,
  errors: ValidationError[]
): number | null {
  const bounds = PROJECTILE_BOUNDS[field];

  if (!(field in record) || record[field] === undefined) {
    errors.push({
      field,
      message: `${field} is required (${bounds.min} to ${bounds.max} ${bounds.unit}).`,
    });
    return null;
  }

  const value = record[field];

  if (typeof value !== "number") {
    errors.push({
      field,
      message: `${field} must be a finite number.`,
    });
    return null;
  }

  if (!Number.isFinite(value)) {
    errors.push({
      field,
      message: `${field} must be a finite number (received ${String(value)}).`,
    });
    return null;
  }

  if (value < bounds.min || value > bounds.max) {
    errors.push({
      field,
      message: `${field} must be between ${bounds.min} and ${bounds.max} ${bounds.unit} (received ${value}).`,
    });
    return null;
  }

  return value;
}

/**
 * Validates runtime projectile parameters against type, finiteness, and MVP bounds.
 * Returns a discriminated union with field-specific messages on failure.
 */
export function validateProjectileParameters(
  input: unknown
): ValidationResult<ProjectileParameters> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      success: false,
      errors: [
        {
          field: "parameters",
          message: "Projectile parameters must be a non-null object.",
        },
      ],
    };
  }

  const record = input as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const initialVelocity = validateNumericField(record, "initialVelocity", errors);
  const launchAngle = validateNumericField(record, "launchAngle", errors);
  const initialHeight = validateNumericField(record, "initialHeight", errors);
  const gravity = validateNumericField(record, "gravity", errors);
  const mass = validateNumericField(record, "mass", errors);

  if (
    errors.length > 0 ||
    initialVelocity === null ||
    launchAngle === null ||
    initialHeight === null ||
    gravity === null ||
    mass === null
  ) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      initialVelocity,
      launchAngle,
      initialHeight,
      gravity,
      mass,
    },
  };
}

/**
 * Asserts that projectile parameters are valid and returns them.
 * Throws a RangeError listing every field error otherwise.
 */
export function assertValidProjectileParameters(
  parameters: ProjectileParameters
): ProjectileParameters {
  const result = validateProjectileParameters(parameters);
  if (!result.success) {
    const details = result.errors.map((err) => `${err.field}: ${err.message}`).join("; ");
    throw new RangeError(`Invalid projectile parameters — ${details}`);
  }
  return result.data;
}

/**
 * Validates trajectory sample count as a finite integer within configured limits.
 */
export function validateSampleCount(sampleCount: unknown): ValidationResult<number> {
  if (typeof sampleCount !== "number" || !Number.isFinite(sampleCount)) {
    return {
      success: false,
      errors: [
        {
          field: "sampleCount",
          message: "sampleCount must be a finite integer.",
        },
      ],
    };
  }

  if (!Number.isInteger(sampleCount)) {
    return {
      success: false,
      errors: [
        {
          field: "sampleCount",
          message: `sampleCount must be an integer (received ${sampleCount}).`,
        },
      ],
    };
  }

  if (sampleCount < TRAJECTORY_LIMITS.minSamples || sampleCount > TRAJECTORY_LIMITS.maxSamples) {
    return {
      success: false,
      errors: [
        {
          field: "sampleCount",
          message: `sampleCount must be between ${TRAJECTORY_LIMITS.minSamples} and ${TRAJECTORY_LIMITS.maxSamples} (received ${sampleCount}).`,
        },
      ],
    };
  }

  return { success: true, data: sampleCount };
}

/**
 * Asserts that a requested trajectory sample count is valid.
 */
export function assertValidSampleCount(sampleCount: number): number {
  const result = validateSampleCount(sampleCount);
  if (!result.success) {
    throw new RangeError(result.errors[0].message);
  }
  return result.data;
}

/**
 * Asserts that an observation time is a finite number.
 */
export function assertFiniteTime(time: number): number {
  if (typeof time !== "number" || !Number.isFinite(time)) {
    throw new RangeError(`Observation time must be a finite number (received ${String(time)}).`);
  }
  return time;
}
