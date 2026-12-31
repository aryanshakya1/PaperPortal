import type {
  ProjectileParameters,
  ProjectileState,
  ProjectileSummary,
} from "@/lib/physics";
import { formatScientific } from "@/lib/lab/projectile-lab";

export type EquationSection =
  | "launch"
  | "kinematics"
  | "predictions"
  | "energy";

export interface EquationEntry {
  readonly id: string;
  readonly section: EquationSection;
  readonly title: string;
  readonly description: string;
  readonly symbolicLatex: string;
  readonly substitutionLatex: string;
  readonly resultLatex: string;
  readonly isInstantaneous: boolean;
  readonly badgeLabel?: string;
  readonly assumptionNote?: string;
}

function fmt(value: number, decimals = 2): string {
  return formatScientific(value, decimals);
}

/**
 * Generates trusted KaTeX expressions using exact results from the physics engine.
 * Automatically selects general elevated-launch formulas when `h0 > 0`.
 */
export function buildEquationEntries(
  parameters: ProjectileParameters,
  summary: ProjectileSummary,
  currentState: ProjectileState
): EquationEntry[] {
  const { initialVelocity: v0, launchAngle: deg, initialHeight: h0, gravity: g, mass: m } =
    parameters;
  const t = currentState.time;
  const isElevated = h0 > 1e-9;

  return [
    // Launch components
    {
      id: "vx0",
      section: "launch",
      title: "Initial horizontal velocity",
      description: "Horizontal component of the launch velocity vector.",
      symbolicLatex: "v_x = v_0 \\cos(\\theta)",
      substitutionLatex: `v_x = ${fmt(v0)} \\cos(${fmt(deg, 1)}^\\circ)`,
      resultLatex: `v_x \\approx ${fmt(summary.initialVelocityX)}\\text{ m/s}`,
      isInstantaneous: false,
    },
    {
      id: "vy0",
      section: "launch",
      title: "Initial vertical velocity",
      description: "Upward component of the launch velocity vector.",
      symbolicLatex: "v_{y0} = v_0 \\sin(\\theta)",
      substitutionLatex: `v_{y0} = ${fmt(v0)} \\sin(${fmt(deg, 1)}^\\circ)`,
      resultLatex: `v_{y0} \\approx ${fmt(summary.initialVelocityY)}\\text{ m/s}`,
      isInstantaneous: false,
    },

    // Instantaneous position & velocity
    {
      id: "xt",
      section: "kinematics",
      title: "Horizontal position",
      description: "Distance traveled horizontally at the current elapsed time.",
      symbolicLatex: "x(t) = v_x t",
      substitutionLatex: `x(${fmt(t)}) = ${fmt(summary.initialVelocityX)} \\cdot ${fmt(t)}`,
      resultLatex: `x \\approx ${fmt(currentState.position.x)}\\text{ m}`,
      isInstantaneous: true,
    },
    {
      id: "yt",
      section: "kinematics",
      title: "Vertical position",
      description: "Height above ground level (y = 0) at the current elapsed time.",
      symbolicLatex: "y(t) = h_0 + v_{y0} t - \\tfrac{1}{2} g t^2",
      substitutionLatex: `y(${fmt(t)}) = ${fmt(h0)} + (${fmt(summary.initialVelocityY)})(${fmt(t)}) - \\tfrac{1}{2}(${fmt(g)})(${fmt(t)})^2`,
      resultLatex: `y \\approx ${fmt(currentState.position.y)}\\text{ m}`,
      isInstantaneous: true,
    },
    {
      id: "vyt",
      section: "kinematics",
      title: "Vertical velocity",
      description: "Instantaneous upward or downward velocity component.",
      symbolicLatex: "v_y(t) = v_{y0} - g t",
      substitutionLatex: `v_y(${fmt(t)}) = ${fmt(summary.initialVelocityY)} - (${fmt(g)})(${fmt(t)})`,
      resultLatex: `v_y \\approx ${fmt(currentState.velocity.y)}\\text{ m/s}`,
      isInstantaneous: true,
    },
    {
      id: "speed",
      section: "kinematics",
      title: "Instantaneous speed",
      description: "Magnitude of the velocity vector at the current time.",
      symbolicLatex: "v(t) = \\sqrt{v_x^2 + v_y(t)^2}",
      substitutionLatex: `v(${fmt(t)}) = \\sqrt{${fmt(currentState.velocity.x)}^2 + (${fmt(currentState.velocity.y)})^2}`,
      resultLatex: `v \\approx ${fmt(currentState.speed)}\\text{ m/s}`,
      isInstantaneous: true,
    },

    // Whole-flight predictions
    {
      id: "t-apex",
      section: "predictions",
      title: "Time to apex",
      description: "Elapsed time when vertical velocity reaches zero.",
      symbolicLatex: "t_{\\text{apex}} = \\frac{v_{y0}}{g}",
      substitutionLatex: `t_{\\text{apex}} = \\frac{${fmt(summary.initialVelocityY)}}{${fmt(g)}}`,
      resultLatex: `t_{\\text{apex}} \\approx ${fmt(summary.timeToApex)}\\text{ s}`,
      isInstantaneous: false,
    },
    {
      id: "h-max",
      section: "predictions",
      title: "Maximum height",
      description: "Peak elevation above ground level (y = 0).",
      symbolicLatex: "H = h_0 + \\frac{v_{y0}^2}{2g}",
      substitutionLatex: `H = ${fmt(h0)} + \\frac{${fmt(summary.initialVelocityY)}^2}{2(${fmt(g)})}`,
      resultLatex: `H \\approx ${fmt(summary.maximumHeight)}\\text{ m}`,
      isInstantaneous: false,
    },
    {
      id: "tof",
      section: "predictions",
      title: "Time of flight",
      description: isElevated
        ? "General flight duration from an elevated launch down to y = 0."
        : "Total flight duration until returning to ground level.",
      symbolicLatex: isElevated
        ? "T = \\frac{v_{y0} + \\sqrt{v_{y0}^2 + 2gh_0}}{g}"
        : "T = \\frac{2 v_{y0}}{g}",
      substitutionLatex: isElevated
        ? `T = \\frac{${fmt(summary.initialVelocityY)} + \\sqrt{${fmt(summary.initialVelocityY)}^2 + 2(${fmt(g)})(${fmt(h0)})}}{${fmt(g)}}`
        : `T = \\frac{2(${fmt(summary.initialVelocityY)})}{${fmt(g)}}`,
      resultLatex: `T \\approx ${fmt(summary.timeOfFlight)}\\text{ s}`,
      isInstantaneous: false,
      assumptionNote: isElevated
        ? "Uses the general quadratic root because h₀ > 0 m."
        : undefined,
    },
    {
      id: "range",
      section: "predictions",
      title: "Horizontal range",
      description: "Total horizontal distance traveled before ground impact.",
      symbolicLatex: isElevated
        ? "R = v_x T"
        : "R = \\frac{v_0^2 \\sin(2\\theta)}{g}",
      substitutionLatex: isElevated
        ? `R = ${fmt(summary.initialVelocityX)} \\cdot ${fmt(summary.timeOfFlight)}`
        : `R = \\frac{${fmt(v0)}^2 \\sin(2 \\cdot ${fmt(deg, 1)}^\\circ)}{${fmt(g)}}`,
      resultLatex: `R \\approx ${fmt(summary.horizontalRange)}\\text{ m}`,
      isInstantaneous: false,
      assumptionNote: isElevated
        ? "Equal-height shortcut does not apply when h₀ > 0 m."
        : "Simplified form valid only because h₀ = 0 m.",
    },
    {
      id: "v-impact",
      section: "predictions",
      title: "Impact speed",
      description: "Instantaneous speed immediately prior to ground contact.",
      symbolicLatex: "v_{\\text{impact}} = \\sqrt{v_0^2 + 2gh_0}",
      substitutionLatex: `v_{\\text{impact}} = \\sqrt{${fmt(v0)}^2 + 2(${fmt(g)})(${fmt(h0)})}`,
      resultLatex: `v_{\\text{impact}} \\approx ${fmt(summary.impactSpeed)}\\text{ m/s}`,
      isInstantaneous: false,
    },

    // Energy
    {
      id: "ke",
      section: "energy",
      title: "Kinetic energy",
      description: "Energy of motion at the current elapsed time.",
      symbolicLatex: "KE = \\tfrac{1}{2} m v^2",
      substitutionLatex: `KE = \\tfrac{1}{2}(${fmt(m)})(${fmt(currentState.speed)})^2`,
      resultLatex: `KE \\approx ${fmt(currentState.energy.kinetic)}\\text{ J}`,
      isInstantaneous: true,
    },
    {
      id: "pe",
      section: "energy",
      title: "Gravitational potential energy",
      description: "Stored energy relative to ground level (y = 0 m).",
      symbolicLatex: "PE = m g y",
      substitutionLatex: `PE = (${fmt(m)})(${fmt(g)})(${fmt(currentState.position.y)})`,
      resultLatex: `PE \\approx ${fmt(currentState.energy.potential)}\\text{ J}`,
      isInstantaneous: true,
    },
    {
      id: "total-e",
      section: "energy",
      title: "Total mechanical energy",
      description: "Sum of kinetic and potential energy (conserved without drag).",
      symbolicLatex: "E = KE + PE",
      substitutionLatex: `E = ${fmt(currentState.energy.kinetic)} + ${fmt(currentState.energy.potential)}`,
      resultLatex: `E \\approx ${fmt(currentState.energy.total)}\\text{ J}`,
      isInstantaneous: true,
    },
  ];
}
