import {
  validateSpringParameters,
  type SpringParameters,
} from "@/lib/physics/spring";
import type { LabSource } from "./lab-transfer";

export interface ParsedSpringTransfer {
  readonly parameters: SpringParameters;
  readonly source: LabSource;
}

/**
 * Serializes ONLY validated numeric spring-mass parameters into URL query params.
 * Canonical format: /lab/spring?m=1&k=20&x=0.2&v=0&c=0&src=scan
 */
export function buildSpringTransferQuery(
  parameters: SpringParameters,
  source: LabSource = "scan"
): string {
  const search = new URLSearchParams();
  search.set("m", String(parameters.mass));
  search.set("k", String(parameters.springConstant));
  search.set("x", String(parameters.initialDisplacement));
  search.set("v", String(parameters.initialVelocity));
  search.set("c", String(parameters.dampingCoefficient));
  if (source !== "manual") {
    search.set("src", source);
  }
  return search.toString();
}

export function parseSpringTransferParams(
  searchParams: { get: (key: string) => string | null }
): ParsedSpringTransfer | null {
  const rawM = searchParams.get("m");
  const rawK = searchParams.get("k");
  const rawX = searchParams.get("x");
  const rawV = searchParams.get("v");
  const rawC = searchParams.get("c");

  if (rawM === null || rawK === null || rawX === null || rawV === null || rawC === null) {
    return null;
  }

  const candidate = {
    mass: Number(rawM),
    springConstant: Number(rawK),
    initialDisplacement: Number(rawX),
    initialVelocity: Number(rawV),
    dampingCoefficient: Number(rawC),
  };

  const validated = validateSpringParameters(candidate);
  if (!validated.success) {
    return null;
  }

  const rawSource = searchParams.get("src");
  const source: LabSource =
    rawSource === "scan" || rawSource === "sample" ? rawSource : "manual";

  return {
    parameters: validated.data,
    source,
  };
}
