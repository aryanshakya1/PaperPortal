import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectileLabClient } from "@/components/lab/ProjectileLabClient";

export const metadata: Metadata = {
  title: "Projectile Motion Lab | PaperPortal",
  description:
    "Interactive 2D projectile motion laboratory with Earth, Moon, Mars, Jupiter, and custom gravity environments, live telemetry, energy distribution, and true-scale plotting.",
};

export default function ProjectileLabPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-secondary)]">
          Loading laboratory…
        </div>
      }
    >
      <ProjectileLabClient />
    </Suspense>
  );
}
