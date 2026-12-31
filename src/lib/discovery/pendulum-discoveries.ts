import { GRAVITY_PRESETS } from "@/lib/physics";
import type { PendulumParameters } from "@/lib/physics/pendulum";
import type { PendulumScenario } from "./pendulum-comparison";

export type PendulumDiscoveryId =
  | "mass-independence"
  | "length-quadruple"
  | "earth-vs-moon"
  | "small-angle-failure"
  | "energy-conversion";

export interface PendulumDiscoveryMeta {
  readonly id: PendulumDiscoveryId;
  readonly title: string;
  readonly question: string;
  readonly observation: string;
  readonly assumptionNote?: string;
  readonly targetMode: "compare" | "graphs";
}

export const PENDULUM_DISCOVERIES: readonly PendulumDiscoveryMeta[] = [
  {
    id: "mass-independence",
    title: "Does a heavier bob swing faster?",
    question: "Compare 1 kg vs 5 kg with identical length, angle, and gravity.",
    observation:
      "Both pendulums swing identically with the exact same period, while energy and string tension scale 5× with mass.",
    targetMode: "compare",
  },
  {
    id: "length-quadruple",
    title: "When length quadruples",
    question: "Compare L = 1 m vs L = 4 m under the same gravity.",
    observation:
      "Because T ∝ √L, quadrupling the string length doubles the oscillation period.",
    assumptionNote: "Mini diagrams auto-fit independently; note the displayed length labels.",
    targetMode: "compare",
  },
  {
    id: "earth-vs-moon",
    title: "Earth vs Moon",
    question: "How much slower does the same pendulum swing on the Moon?",
    observation:
      "Because T ∝ 1/√g, the Moon pendulum takes about 2.46× longer to complete each full oscillation.",
    targetMode: "compare",
  },
  {
    id: "small-angle-failure",
    title: "Small-angle limit",
    question: "Compare 5° vs 75° release angles to see amplitude drift.",
    observation:
      "At 5°, the small-angle formula is within 0.05%. At 75°, the true nonlinear period is noticeably longer.",
    targetMode: "compare",
  },
  {
    id: "energy-conversion",
    title: "Where does the energy go?",
    question: "Inspect KE and PE at the lowest point versus release.",
    observation:
      "At the lowest point, potential energy reaches zero while kinetic energy equals the initial total energy E₀.",
    targetMode: "graphs",
  },
];

export function buildPendulumDiscoveryScenarios(
  id: PendulumDiscoveryId,
  base: PendulumParameters
): PendulumScenario[] {
  const safeAngle = Math.abs(base.releaseAngle) >= 1 ? base.releaseAngle : 30;

  switch (id) {
    case "mass-independence":
      return [
        {
          id: "mass-1",
          name: "1 kg bob",
          parameters: { ...base, releaseAngle: safeAngle, mass: 1, initialAngularVelocity: 0 },
          color: "#60A5FA",
        },
        {
          id: "mass-5",
          name: "5 kg bob",
          parameters: { ...base, releaseAngle: safeAngle, mass: 5, initialAngularVelocity: 0 },
          color: "#2DD4BF",
        },
      ];

    case "length-quadruple":
      return [
        {
          id: "len-1",
          name: "L = 1 m",
          parameters: { ...base, releaseAngle: safeAngle, length: 1, initialAngularVelocity: 0 },
          color: "#60A5FA",
        },
        {
          id: "len-4",
          name: "L = 4 m",
          parameters: { ...base, releaseAngle: safeAngle, length: 4, initialAngularVelocity: 0 },
          color: "#FB923C",
        },
      ];

    case "earth-vs-moon":
      return [
        {
          id: "earth",
          name: "Earth",
          parameters: {
            ...base,
            releaseAngle: safeAngle,
            gravity: GRAVITY_PRESETS.earth.gravity,
            initialAngularVelocity: 0,
          },
          color: "#60A5FA",
        },
        {
          id: "moon",
          name: "Moon",
          parameters: {
            ...base,
            releaseAngle: safeAngle,
            gravity: GRAVITY_PRESETS.moon.gravity,
            initialAngularVelocity: 0,
          },
          color: "#C4B5FD",
        },
      ];

    case "small-angle-failure":
      return [
        {
          id: "angle-5",
          name: "5° (small angle)",
          parameters: { ...base, releaseAngle: 5, initialAngularVelocity: 0 },
          color: "#2DD4BF",
        },
        {
          id: "angle-75",
          name: "75° (large angle)",
          parameters: { ...base, releaseAngle: 75, initialAngularVelocity: 0 },
          color: "#FB923C",
        },
      ];

    case "energy-conversion":
      return [
        {
          id: "energy",
          name: "Active pendulum",
          parameters: { ...base, initialAngularVelocity: 0 },
          color: "#60A5FA",
        },
      ];
  }
}
