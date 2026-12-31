import type { ProjectileParameters } from "@/lib/physics";
import type { ComparisonScenario } from "./comparison";

export type DiscoveryId =
  | "complementary-angles"
  | "mass-independence"
  | "maximum-range"
  | "half-gravity"
  | "energy-conservation";

export interface DiscoveryMeta {
  readonly id: DiscoveryId;
  readonly title: string;
  readonly question: string;
  readonly explanation: string;
  readonly observation: string;
  readonly targetMode: "compare" | "graphs";
}

export const DISCOVERIES: readonly DiscoveryMeta[] = [
  {
    id: "complementary-angles",
    title: "Complementary Angles",
    question: "Can two different launch angles land at the same point?",
    explanation: "Compare 30° and 60° from ground level (h₀ = 0 m) at equal speed and gravity.",
    observation: "Both land at the exact same range, while 60° reaches three times higher and stays airborne longer.",
    targetMode: "compare",
  },
  {
    id: "mass-independence",
    title: "Does Mass Matter?",
    question: "Does a heavier projectile travel farther?",
    explanation: "Compare 1 kg and 10 kg with identical launch conditions.",
    observation: "Both trajectories overlap identically because gravitational acceleration does not depend on mass — only energy scales by 10×.",
    targetMode: "compare",
  },
  {
    id: "maximum-range",
    title: "Maximum Range",
    question: "Which launch angle travels farthest?",
    explanation: "Compare 15°, 30°, 45°, 60°, and 75° from ground level (h₀ = 0 m).",
    observation: "45° maximizes horizontal range when launch and landing heights match with zero air resistance.",
    targetMode: "compare",
  },
  {
    id: "half-gravity",
    title: "Half Gravity",
    question: "What happens if gravity is cut in half?",
    explanation: "Compare your current gravity against half its value (clamped to valid bounds).",
    observation: "At equal launch/landing heights (h₀ = 0 m), halving gravity doubles range, maximum height, and flight time.",
    targetMode: "compare",
  },
  {
    id: "energy-conservation",
    title: "Energy Conservation",
    question: "Where does the projectile's kinetic energy go?",
    explanation: "Jump to the apex and inspect the synchronized Energy vs Time graph.",
    observation: "Kinetic energy converts into potential energy during ascent while total energy remains constant. Non-vertical launches retain horizontal KE at the apex.",
    targetMode: "graphs",
  },
];

export function buildDiscoveryScenarios(
  id: DiscoveryId,
  base: ProjectileParameters
): ComparisonScenario[] {
  const safeV = base.initialVelocity > 0 ? base.initialVelocity : 20;

  switch (id) {
    case "complementary-angles":
      return [
        {
          id: "angle-30",
          name: "30° Launch",
          parameters: { ...base, initialVelocity: safeV, launchAngle: 30, initialHeight: 0 },
          color: "#60A5FA",
          marker: "circle",
        },
        {
          id: "angle-60",
          name: "60° Launch",
          parameters: { ...base, initialVelocity: safeV, launchAngle: 60, initialHeight: 0 },
          color: "#FB923C",
          dashArray: "7 4",
          marker: "diamond",
        },
      ];

    case "mass-independence":
      return [
        {
          id: "mass-1",
          name: "1 kg",
          parameters: { ...base, mass: 1 },
          color: "#60A5FA",
          marker: "circle",
        },
        {
          id: "mass-10",
          name: "10 kg",
          parameters: { ...base, mass: 10 },
          color: "#2DD4BF",
          dashArray: "6 5",
          marker: "square",
        },
      ];

    case "maximum-range":
      return [
        { id: "a15", name: "15°", parameters: { ...base, initialVelocity: safeV, launchAngle: 15, initialHeight: 0 }, color: "#94A3B8", dashArray: "3 3", marker: "circle" },
        { id: "a30", name: "30°", parameters: { ...base, initialVelocity: safeV, launchAngle: 30, initialHeight: 0 }, color: "#60A5FA", marker: "square" },
        { id: "a45", name: "45° (max)", parameters: { ...base, initialVelocity: safeV, launchAngle: 45, initialHeight: 0 }, color: "#2DD4BF", marker: "diamond" },
        { id: "a60", name: "60°", parameters: { ...base, initialVelocity: safeV, launchAngle: 60, initialHeight: 0 }, color: "#FB923C", dashArray: "6 4", marker: "triangle" },
        { id: "a75", name: "75°", parameters: { ...base, initialVelocity: safeV, launchAngle: 75, initialHeight: 0 }, color: "#C4B5FD", dashArray: "2 3", marker: "circle" },
      ];

    case "half-gravity": {
      const halfG = Math.max(0.1, base.gravity / 2);
      return [
        { id: "g-full", name: `g = ${base.gravity.toFixed(2)}`, parameters: { ...base }, color: "#60A5FA", marker: "circle" },
        { id: "g-half", name: `½g = ${halfG.toFixed(2)}`, parameters: { ...base, gravity: halfG }, color: "#C4B5FD", dashArray: "7 4", marker: "diamond" },
      ];
    }

    case "energy-conservation":
      return [
        { id: "energy", name: "Active", parameters: { ...base }, color: "#60A5FA", marker: "circle" },
      ];
  }
}
