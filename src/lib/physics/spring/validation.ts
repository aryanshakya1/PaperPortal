import type { ValidationError, ValidationResult } from "../types";
import type { SpringParameters } from "./types";

export const DEFAULT_SPRING_PARAMETERS: SpringParameters = {
  mass: 1,
  springConstant: 20,
  initialDisplacement: 0.2,
  initialVelocity: 0,
  dampingCoefficient: 0,
} as const;

export const SPRING_BOUNDS = {
  mass: { min: 0.05, max: 50, unit: "kg", sliderMin: 0.1, sliderMax: 10 },
  springConstant: { min: 0.1, max: 500, unit: "N/m", sliderMin: 1, sliderMax: 100 },
  initialDisplacement: { min: -1, max: 1, unit: "m", sliderMin: -0.5, sliderMax: 0.5 },
  initialVelocity: { min: -5, max: 5, unit: "m/s", sliderMin: -2, sliderMax: 2 },
  dampingCoefficient: { min: 0, max: 1600, unit: "N·s/m", sliderMin: 0, sliderMax: 40 },
} as const;

export const CRITICAL_ZETA_TOLERANCE = 1e-5;

function validateFiniteInRange(
  field: keyof SpringParameters,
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

export function validateSpringParameters(
  raw: Partial<SpringParameters>
): ValidationResult<SpringParameters> {
  const errors: ValidationError[] = [];

  validateFiniteInRange(
    "mass",
    "Mass",
    raw.mass,
    SPRING_BOUNDS.mass.min,
    SPRING_BOUNDS.mass.max,
    SPRING_BOUNDS.mass.unit,
    errors
  );

  validateFiniteInRange(
    "springConstant",
    "Spring constant",
    raw.springConstant,
    SPRING_BOUNDS.springConstant.min,
    SPRING_BOUNDS.springConstant.max,
    SPRING_BOUNDS.springConstant.unit,
    errors
  );

  validateFiniteInRange(
    "initialDisplacement",
    "Initial displacement",
    raw.initialDisplacement,
    SPRING_BOUNDS.initialDisplacement.min,
    SPRING_BOUNDS.initialDisplacement.max,
    SPRING_BOUNDS.initialDisplacement.unit,
    errors
  );

  validateFiniteInRange(
    "initialVelocity",
    "Initial velocity",
    raw.initialVelocity,
    SPRING_BOUNDS.initialVelocity.min,
    SPRING_BOUNDS.initialVelocity.max,
    SPRING_BOUNDS.initialVelocity.unit,
    errors
  );

  validateFiniteInRange(
    "dampingCoefficient",
    "Damping coefficient",
    raw.dampingCoefficient,
    SPRING_BOUNDS.dampingCoefficient.min,
    SPRING_BOUNDS.dampingCoefficient.max,
    SPRING_BOUNDS.dampingCoefficient.unit,
    errors
  );

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      mass: raw.mass as number,
      springConstant: raw.springConstant as number,
      initialDisplacement: raw.initialDisplacement as number,
      initialVelocity: raw.initialVelocity as number,
      dampingCoefficient: raw.dampingCoefficient as number,
    },
  };
}

export function assertValidSpringParameters(params: SpringParameters): void {
  const result = validateSpringParameters(params);
  if (!result.success) {
    throw new RangeError(
      `Invalid spring parameters: ${result.errors.map((e) => e.message).join(" ")}`
    );
  }
}
