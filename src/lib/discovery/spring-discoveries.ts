import { dampingRatioToCoefficient, type SpringParameters } from "@/lib/physics/spring";
import { buildFourRegimeScenarios, type SpringScenario } from "./spring-comparison";

export type SpringDiscoveryId =
  | "mass-scaling"
  | "stiffness-scaling"
  | "amplitude-independence"
  | "energy-exchange"
  | "damping-regimes"
  | "phase-space-spiral";

export interface SpringDiscoveryMeta {
  readonly id: SpringDiscoveryId;
  readonly title: string;
  readonly question: string;
  readonly observation: string;
  readonly targetMode: "compare" | "graphs";
}

export const SPRING_DISCOVERIES: readonly SpringDiscoveryMeta[] = [
  {
    id: "mass-scaling",
    title: "Heavier mass",
    question: "Does a heavier mass oscillate more slowly?",
    observation: "Because T₀ ∝ √m, quadrupling mass from 1 kg to 4 kg doubles the natural period.",
    targetMode: "compare",
  },
  {
    id: "stiffness-scaling",
    title: "Stiffer spring",
    question: "What happens when stiffness quadruples?",
    observation: "Because T₀ ∝ 1/√k, increasing k from 20 to 80 N/m cuts the natural period in half.",
    targetMode: "compare",
  },
  {
    id: "amplitude-independence",
    title: "Amplitude & period",
    question: "Does stretching farther change the period?",
    observation: "For an ideal linear spring, 0.10 m and 0.30 m share the same period while energy increases 9×.",
    targetMode: "compare",
  },
  {
    id: "energy-exchange",
    title: "Where does energy go?",
    question: "Compare KE and PE at equilibrium vs release.",
    observation: "At equilibrium, potential energy is zero and kinetic energy peaks at E₀.",
    targetMode: "graphs",
  },
  {
    id: "damping-regimes",
    title: "No repeated oscillations",
    question: "Which regime settles fastest without overshoot?",
    observation: "For release from rest, critical damping (ζ = 1) returns rapidly without repeated oscillations.",
    targetMode: "compare",
  },
  {
    id: "phase-space-spiral",
    title: "Ellipse vs spiral",
    question: "Why does damping turn the phase-space ellipse into a spiral?",
    observation: "Each damped swing loses mechanical energy, shrinking the radius of the (x, v) trajectory toward (0, 0).",
    targetMode: "graphs",
  },
];

export function buildSpringDiscoveryScenarios(
  id: SpringDiscoveryId,
  base: SpringParameters
): SpringScenario[] {
  const safeX = Math.abs(base.initialDisplacement) >= 0.05 ? base.initialDisplacement : 0.2;

  switch (id) {
    case "mass-scaling":
      return [
        {
          id: "m1",
          name: "m = 1 kg",
          subtitle: "k = 20 N/m · c = 0",
          color: "#60A5FA",
          parameters: { mass: 1, springConstant: 20, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
        {
          id: "m4",
          name: "m = 4 kg",
          subtitle: "k = 20 N/m · c = 0",
          color: "#FB923C",
          parameters: { mass: 4, springConstant: 20, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
      ];

    case "stiffness-scaling":
      return [
        {
          id: "k20",
          name: "k = 20 N/m",
          subtitle: "m = 1 kg · c = 0",
          color: "#60A5FA",
          parameters: { mass: 1, springConstant: 20, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
        {
          id: "k80",
          name: "k = 80 N/m",
          subtitle: "m = 1 kg · c = 0",
          color: "#2DD4BF",
          parameters: { mass: 1, springConstant: 80, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
      ];

    case "amplitude-independence":
      return [
        {
          id: "a10",
          name: "x₀ = 0.10 m",
          subtitle: "E₀ = 0.10 J",
          color: "#60A5FA",
          parameters: { mass: 1, springConstant: 20, initialDisplacement: 0.1, initialVelocity: 0, dampingCoefficient: 0 },
        },
        {
          id: "a30",
          name: "x₀ = 0.30 m",
          subtitle: "E₀ = 0.90 J",
          color: "#C4B5FD",
          parameters: { mass: 1, springConstant: 20, initialDisplacement: 0.3, initialVelocity: 0, dampingCoefficient: 0 },
        },
      ];

    case "damping-regimes":
      return buildFourRegimeScenarios({ ...base, initialDisplacement: safeX, initialVelocity: 0 });

    case "phase-space-spiral":
      return [
        {
          id: "undamped",
          name: "Undamped",
          subtitle: "ζ = 0",
          color: "#60A5FA",
          parameters: { ...base, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
        {
          id: "underdamped",
          name: "Underdamped",
          subtitle: "ζ = 0.2",
          color: "#2DD4BF",
          parameters: {
            ...base,
            initialDisplacement: safeX,
            initialVelocity: 0,
            dampingCoefficient: dampingRatioToCoefficient(0.2, base.mass, base.springConstant),
          },
        },
      ];

    case "energy-exchange":
      return [
        {
          id: "energy",
          name: "Active undamped",
          subtitle: "c = 0",
          color: "#60A5FA",
          parameters: { ...base, initialDisplacement: safeX, initialVelocity: 0, dampingCoefficient: 0 },
        },
      ];
  }
}
