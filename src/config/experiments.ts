export type ExperimentId = "projectile" | "pendulum" | "spring";

export interface ExperimentMeta {
  id: ExperimentId;
  title: string;
  description: string;
  concepts: string[];
  status: "preview" | "upcoming";
  statusLabel: string;
  href?: string;
}

export const EXPERIMENTS: ExperimentMeta[] = [
  {
    id: "projectile",
    title: "Projectile Motion",
    description:
      "Explore how launch angle, velocity and gravity shape a trajectory.",
    concepts: ["Kinematics", "Gravity", "Vectors"],
    status: "preview",
    statusLabel: "Interactive lab",
    href: "/lab/projectile",
  },
  {
    id: "pendulum",
    title: "Simple Pendulum",
    description:
      "Discover how length, amplitude and gravity govern nonlinear oscillation.",
    concepts: ["Periodic motion", "Energy", "Nonlinear"],
    status: "preview",
    statusLabel: "Interactive lab",
    href: "/lab/pendulum",
  },
  {
    id: "spring",
    title: "Spring-Mass System",
    description:
      "Explore Hooke's law, viscous damping regimes and phase space.",
    concepts: ["Hooke's law", "Harmonic motion", "Damping"],
    status: "preview",
    statusLabel: "Interactive lab",
    href: "/lab/spring",
  },
];
