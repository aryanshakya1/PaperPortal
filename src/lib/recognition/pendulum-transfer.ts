import {
  validatePendulumParameters,
  type PendulumParameters,
} from "@/lib/physics/pendulum";
import { resolvePendulumEnvironment } from "@/lib/lab/pendulum-lab";
import type { EnvironmentId } from "@/lib/lab/projectile-lab";
import type { LabSource } from "./lab-transfer";

export interface ParsedPendulumTransfer {
  readonly parameters: PendulumParameters;
  readonly environment: EnvironmentId;
  readonly source: LabSource;
}

/**
 * Serializes ONLY validated numerical pendulum parameters into URL query params.
 * Never includes images, base64 data, filenames, raw AI output, or API keys.
 */
export function buildPendulumTransferQuery(
  parameters: PendulumParameters,
  source: LabSource = "scan"
): string {
  const search = new URLSearchParams();
  search.set("length", String(parameters.length));
  search.set("angle", String(parameters.releaseAngle));
  search.set("m", String(parameters.mass));
  search.set("g", String(parameters.gravity));
  if (source !== "manual") {
    search.set("src", source);
  }
  return search.toString();
}

/**
 * Parses and independently validates pendulum parameters from URL query params.
 * Canonical format: /lab/pendulum?length=1&angle=30&m=0.5&g=9.81&src=scan
 */
export function parsePendulumTransferParams(
  searchParams: { get: (key: string) => string | null }
): ParsedPendulumTransfer | null {
  const rawLength = searchParams.get("length");
  const rawAngle = searchParams.get("angle");
  const rawM = searchParams.get("m");
  const rawG = searchParams.get("g");

  if (rawLength === null || rawAngle === null || rawM === null || rawG === null) {
    return null;
  }

  const candidate = {
    length: Number(rawLength),
    releaseAngle: Number(rawAngle),
    mass: Number(rawM),
    gravity: Number(rawG),
    initialAngularVelocity: 0,
  };

  const validated = validatePendulumParameters(candidate);
  if (!validated.success) {
    return null;
  }

  const rawSource = searchParams.get("src");
  const source: LabSource =
    rawSource === "scan" || rawSource === "sample" ? rawSource : "manual";

  return {
    parameters: validated.data,
    environment: resolvePendulumEnvironment(validated.data.gravity),
    source,
  };
}
