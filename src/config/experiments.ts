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
      "Discover how length and gravity affect oscillation.",
    concepts: ["Periodic motion", "Energy"],
    status: "upcoming",
    statusLabel: "Coming soon",
  },
  {
    id: "spring",
    title: "Spring-Mass System",
    description:
      "Explore the relationship between force, mass and displacement.",
    concepts: ["Hooke's law", "Harmonic motion"],
    status: "upcoming",
    statusLabel: "Coming soon",
  },
];
