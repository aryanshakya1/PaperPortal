import { GRAVITY_PRESETS } from "../constants";
import type { ValidationError, ValidationResult } from "../types";
import type { PendulumParameters } from "./types";

export const DEFAULT_PENDULUM_PARAMETERS: PendulumParameters = {
  length: 1,
  releaseAngle: 30,
  mass: 1,
  gravity: GRAVITY_PRESETS.earth.gravity,
  initialAngularVelocity: 0,
} as const;

export const PENDULUM_BOUNDS = {
  length: { min: 0.1, max: 10, unit: "m", sliderMin: 0.1, sliderMax: 5 },
  releaseAngle: { min: -90, max: 90, unit: "°", sliderMin: -90, sliderMax: 90 },
  mass: { min: 0.01, max: 100, unit: "kg", sliderMin: 0.01, sliderMax: 10 },
  gravity: { min: 0.1, max: 100, unit: "m/s²", sliderMin: 0.1, sliderMax: 30 },
} as const;

export const OBSERVATION_CYCLES = 5;

function validateFiniteInRange(
  field: keyof PendulumParameters,
  label: string,
  value: unknown,
  min: number,
  max: number,
  unit: string,
  errors: ValidationError[]
): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    errors.push({ field, message: `${label} must be a valid finite number.` });
    return;
  }
  if (value < min || value > max) {
    errors.push({
      field,
      message: `${label} must be between ${min} and ${max} ${unit}.`,
    });
  }
}

export function validatePendulumParameters(
  raw: Partial<PendulumParameters>
): ValidationResult<PendulumParameters> {
  const errors: ValidationError[] = [];

  validateFiniteInRange(
    "length",
    "String length",
    raw.length,
    PENDULUM_BOUNDS.length.min,
    PENDULUM_BOUNDS.length.max,
    PENDULUM_BOUNDS.length.unit,
    errors
  );

  validateFiniteInRange(
    "releaseAngle",
    "Release angle",
    raw.releaseAngle,
    PENDULUM_BOUNDS.releaseAngle.min,
    PENDULUM_BOUNDS.releaseAngle.max,
    PENDULUM_BOUNDS.releaseAngle.unit,
    errors
  );

  validateFiniteInRange(
    "mass",
    "Bob mass",
    raw.mass,
    PENDULUM_BOUNDS.mass.min,
    PENDULUM_BOUNDS.mass.max,
    PENDULUM_BOUNDS.mass.unit,
    errors
  );

  validateFiniteInRange(
    "gravity",
    "Gravity",
    raw.gravity,
    PENDULUM_BOUNDS.gravity.min,
    PENDULUM_BOUNDS.gravity.max,
    PENDULUM_BOUNDS.gravity.unit,
    errors
  );

  const omega0 = raw.initialAngularVelocity ?? 0;
  if (typeof omega0 !== "number" || !Number.isFinite(omega0)) {
    errors.push({
      field: "initialAngularVelocity",
      message: "Initial angular velocity must be a finite number.",
    });
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      length: raw.length as number,
      releaseAngle: raw.releaseAngle as number,
      mass: raw.mass as number,
      gravity: raw.gravity as number,
      initialAngularVelocity: omega0,
    },
  };
}

export function assertValidPendulumParameters(params: PendulumParameters): void {
  const result = validatePendulumParameters(params);
  if (!result.success) {
    const details = result.errors.map((e) => e.message).join(" ");
    throw new RangeError(`Invalid pendulum parameters: ${details}`);
  }
}
