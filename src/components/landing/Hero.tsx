import { ArrowRight, Camera, Cpu, PlayCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { ProjectilePreview } from "@/components/landing/ProjectilePreview";

const workflowSteps = [
  { label: "Sketch", icon: Camera },
  { label: "Recognize", icon: Cpu },
  { label: "Simulate", icon: PlayCircle },
];

export function Hero() {
  return (
    <section
      id="top"
      className="bg-lab-grid relative border-b border-[var(--border)] bg-[var(--bg)]"
    >
      <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-14">
        {/* Left editorial column */}
        <div className="lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold tracking-[0.08em] text-[var(--accent)]">
            INTERACTIVE PHYSICS LAB
          </div>

          <h1 className="mt-5 font-[family-name:var(--font-display)] text-[clamp(2.15rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-primary)]">
            Turn your sketches{" "}
            <span className="text-[var(--accent)]">into simulations.</span>
          </h1>

          <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Draw a physics experiment on paper. Snap a photo and watch it become
            an interactive simulation with real equations, live measurements and
            adjustable variables.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink href="/scan" variant="primary" size="lg">
              Scan a sketch
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/lab/projectile" variant="secondary" size="lg">
              Explore the lab
            </ButtonLink>
          </div>

          {/* Workflow strip */}
          <div className="mt-8 border-t border-[var(--border)] pt-5">
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Workflow
            </p>
            <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs font-medium text-[var(--text-primary)] sm:text-[13px]">
              {workflowSteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li key={step.label} className="inline-flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
                      <Icon
                        className="h-3.5 w-3.5 text-[var(--scientific)]"
                        aria-hidden="true"
                      />
                      {step.label}
                    </span>
                    {index < workflowSteps.length - 1 && (
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Right interactive preview centerpiece */}
        <div className="lg:col-span-7">
          <ProjectilePreview />
        </div>
      </div>
    </section>
  );
}
