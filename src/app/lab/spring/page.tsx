import { Suspense } from "react";
import type { Metadata } from "next";
import { SpringLabClient } from "@/components/lab/spring/SpringLabClient";

export const metadata: Metadata = {
  title: "Spring-Mass Lab | PaperPortal",
  description:
    "Explore simple harmonic motion, viscous damping regimes, phase space portraits, energy dissipation, live graphs, and mathematical equations.",
};

export default function SpringLabPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-secondary)]">
          Loading spring-mass laboratory…
        </div>
      }
    >
      <SpringLabClient />
    </Suspense>
  );
}
