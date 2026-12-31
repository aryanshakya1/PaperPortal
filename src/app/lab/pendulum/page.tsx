import { Suspense } from "react";
import type { Metadata } from "next";
import { PendulumLabClient } from "@/components/lab/pendulum/PendulumLabClient";

export const metadata: Metadata = {
  title: "Simple Pendulum Lab | PaperPortal",
  description:
    "Explore nonlinear pendulum oscillations, energy conservation, planetary gravity comparisons, live graphs, and mathematical equations.",
};

export default function PendulumLabPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-secondary)]">
          Loading pendulum laboratory…
        </div>
      }
    >
      <PendulumLabClient />
    </Suspense>
  );
}
