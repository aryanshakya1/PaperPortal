import type { ParameterKey } from "./types";

export interface UnitConversionResult {
  readonly success: true;
  readonly normalizedValue: number;
  readonly canonicalOriginalUnit: string;
  readonly targetUnit: string;
  readonly converted: boolean;
}

export interface UnitConversionError {
  readonly success: false;
  readonly reason: string;
}

export type ConversionOutcome = UnitConversionResult | UnitConversionError;

function cleanUnit(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replaceAll("²", "2")
    .replaceAll("⁻", "-")
    .replaceAll("−", "-")
    .replaceAll("°", "deg")
    .replace(/\s+/g, " ");
}

/**
 * Deterministic SI unit converter for projectile motion quantities.
 * Never uses eval, never silently assumes a default unit for unknown strings,
 * and never rounds intermediate values.
 */
export function normalizeMeasurementUnit(
  key: ParameterKey,
  value: number,
  rawUnit: string | null | undefined
): ConversionOutcome {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { success: false, reason: "Measurement value must be a finite number." };
  }

  if (typeof rawUnit !== "string" || rawUnit.trim() === "") {
    return {
      success: false,
      reason: "Unit is missing. Please confirm the measurement in the expected unit.",
    };
  }

  const unit = cleanUnit(rawUnit);

  switch (key) {
    case "initialVelocity": {
      if (
        unit === "m/s" ||
        unit === "m s-1" ||
        unit === "m s^-1" ||
        unit === "m/sec" ||
        unit === "mps"
      ) {
        return {
          success: true,
          normalizedValue: value,
          canonicalOriginalUnit: "m/s",
          targetUnit: "m/s",
          converted: false,
        };
      }
      if (unit === "km/h" || unit === "kmph" || unit === "kph" || unit === "km/hr") {
        return {
          success: true,
          normalizedValue: value / 3.6,
          canonicalOriginalUnit: "km/h",
          targetUnit: "m/s",
          converted: true,
        };
      }
      if (unit === "cm/s" || unit === "cm s-1" || unit === "cm s^-1") {
        return {
          success: true,
          normalizedValue: value / 100,
          canonicalOriginalUnit: "cm/s",
          targetUnit: "m/s",
          converted: true,
        };
      }
      return {
        success: false,
        reason: `Unsupported speed unit "${rawUnit.trim()}". Use m/s, km/h, or cm/s.`,
      };
    }

    case "initialHeight": {
      if (unit === "m" || unit === "meter" || unit === "meters" || unit === "metre" || unit === "metres") {
        return {
          success: true,
          normalizedValue: value,
          canonicalOriginalUnit: "m",
          targetUnit: "m",
          converted: false,
        };
      }
      if (unit === "cm" || unit === "centimeter" || unit === "centimeters" || unit === "centimetre" || unit === "centimetres") {
        return {
          success: true,
          normalizedValue: value / 100,
          canonicalOriginalUnit: "cm",
          targetUnit: "m",
          converted: true,
        };
      }
      if (unit === "mm" || unit === "millimeter" || unit === "millimeters" || unit === "millimetre" || unit === "millimetres") {
        return {
          success: true,
          normalizedValue: value / 1000,
          canonicalOriginalUnit: "mm",
          targetUnit: "m",
          converted: true,
        };
      }
      if (unit === "km" || unit === "kilometer" || unit === "kilometers" || unit === "kilometre" || unit === "kilometres") {
        return {
          success: true,
          normalizedValue: value * 1000,
          canonicalOriginalUnit: "km",
          targetUnit: "m",
          converted: true,
        };
      }
      return {
        success: false,
        reason: `Unsupported length unit "${rawUnit.trim()}". Use m, cm, mm, or km.`,
      };
    }

    case "launchAngle": {
      if (unit === "deg" || unit === "degree" || unit === "degrees") {
        return {
          success: true,
          normalizedValue: value,
          canonicalOriginalUnit: "°",
          targetUnit: "°",
          converted: false,
        };
      }
      if (unit === "rad" || unit === "radian" || unit === "radians") {
        return {
          success: true,
          normalizedValue: (value * 180) / Math.PI,
          canonicalOriginalUnit: "rad",
          targetUnit: "°",
          converted: true,
        };
      }
      return {
        success: false,
        reason: `Unsupported angle unit "${rawUnit.trim()}". Use degrees (°) or radians (rad).`,
      };
    }

    case "mass": {
      if (unit === "kg" || unit === "kilogram" || unit === "kilograms") {
        return {
          success: true,
          normalizedValue: value,
          canonicalOriginalUnit: "kg",
          targetUnit: "kg",
          converted: false,
        };
      }
      if (unit === "g" || unit === "gram" || unit === "grams") {
        return {
          success: true,
          normalizedValue: value / 1000,
          canonicalOriginalUnit: "g",
          targetUnit: "kg",
          converted: true,
        };
      }
      return {
        success: false,
        reason: `Unsupported mass unit "${rawUnit.trim()}". Use kg or g.`,
      };
    }

    case "gravity": {
      if (
        unit === "m/s2" ||
        unit === "m/s^2" ||
        unit === "m s-2" ||
        unit === "m s^-2"
      ) {
        return {
          success: true,
          normalizedValue: value,
          canonicalOriginalUnit: "m/s²",
          targetUnit: "m/s²",
          converted: false,
        };
      }
      if (
        unit === "cm/s2" ||
        unit === "cm/s^2" ||
        unit === "cm s-2" ||
        unit === "cm s^-2"
      ) {
        return {
          success: true,
          normalizedValue: value / 100,
          canonicalOriginalUnit: "cm/s²",
          targetUnit: "m/s²",
          converted: true,
        };
      }
      return {
        success: false,
        reason: `Unsupported acceleration unit "${rawUnit.trim()}". Use m/s² or cm/s².`,
      };
    }
  }
}
