import {
  GRAVITY_PRESETS,
  validateProjectileParameters,
  type ProjectileParameters,
} from "@/lib/physics";
import type { EnvironmentId } from "@/lib/lab/projectile-lab";

export type LabSource = "scan" | "sample" | "manual";

export interface ParsedLabTransfer {
  readonly parameters: ProjectileParameters;
  readonly environment: EnvironmentId;
  readonly source: LabSource;
}

function resolveEnv(gravity: number): EnvironmentId {
  const tol = 1e-4;
  if (Math.abs(gravity - GRAVITY_PRESETS.earth.gravity) < tol) return "earth";
  if (Math.abs(gravity - GRAVITY_PRESETS.moon.gravity) < tol) return "moon";
  if (Math.abs(gravity - GRAVITY_PRESETS.mars.gravity) < tol) return "mars";
  if (Math.abs(gravity - GRAVITY_PRESETS.jupiter.gravity) < tol) return "jupiter";
  return "custom";
}

/**
 * Serializes ONLY validated numerical scientific parameters into URL query params.
 * Never includes images, base64 data, filenames, raw AI output, or API keys.
 */
export function buildLabTransferQuery(
  parameters: ProjectileParameters,
  source: LabSource = "scan"
): string {
  const search = new URLSearchParams();
  search.set("v", String(parameters.initialVelocity));
  search.set("angle", String(parameters.launchAngle));
  search.set("h", String(parameters.initialHeight));
  search.set("g", String(parameters.gravity));
  search.set("m", String(parameters.mass));
  if (source !== "manual") {
    search.set("src", source);
  }
  return search.toString();
}

/**
 * Parses and independently validates scientific parameters from URL query params.
 * Returns `null` if required params are missing or fail physics bounds validation.
 */
export function parseLabTransferParams(
  searchParams: { get: (key: string) => string | null }
): ParsedLabTransfer | null {
  const rawV = searchParams.get("v");
  const rawAngle = searchParams.get("angle");
  const rawH = searchParams.get("h");
  const rawG = searchParams.get("g");
  const rawM = searchParams.get("m");

  if (rawV === null || rawAngle === null || rawH === null || rawG === null || rawM === null) {
    return null;
  }

  const candidate = {
    initialVelocity: Number(rawV),
    launchAngle: Number(rawAngle),
    initialHeight: Number(rawH),
    gravity: Number(rawG),
    mass: Number(rawM),
  };

  const validated = validateProjectileParameters(candidate);
  if (!validated.success) {
    return null;
  }

  const rawSource = searchParams.get("src");
  const source: LabSource =
    rawSource === "scan" || rawSource === "sample" ? rawSource : "manual";

  return {
    parameters: validated.data,
    environment: resolveEnv(validated.data.gravity),
    source,
  };
}
