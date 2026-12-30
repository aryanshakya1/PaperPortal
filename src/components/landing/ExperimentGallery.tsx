import { ArrowUpRight, Clock } from "lucide-react";
import { EXPERIMENTS, type ExperimentId } from "@/config/experiments";
import { ProjectileIllustration } from "@/components/illustrations/ProjectileIllustration";
import { PendulumIllustration } from "@/components/illustrations/PendulumIllustration";
import { SpringIllustration } from "@/components/illustrations/SpringIllustration";

function renderIllustration(id: ExperimentId) {
  switch (id) {
    case "projectile":
      return <ProjectileIllustration />;
    case "pendulum":
      return <PendulumIllustration />;
    case "spring":
      return <SpringIllustration />;
  }
}

export function ExperimentGallery() {
  return (
    <section
      id="experiments"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--surface)] py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Explore the experiments
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Start with a familiar concept and discover what changes when you
            adjust the variables.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {EXPERIMENTS.map((experiment) => {
            const isPreview = experiment.status === "preview" && experiment.href;

            const cardContent = (
              <>
                <div className="relative overflow-hidden border-b border-[var(--border)] bg-[#F8FAFC] p-4 transition-colors group-hover:bg-[#F1F5F9]">
                  <div className="aspect-[16/9] w-full">
                    {renderIllustration(experiment.id)}
                  </div>
                  <span
                    className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isPreview
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-[var(--border)] bg-white text-[var(--text-secondary)]"
                    }`}
                  >
                    {!isPreview && <Clock className="h-3 w-3" aria-hidden="true" />}
                    {experiment.statusLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
                      {experiment.title}
                    </h3>
                    {isPreview && (
                      <ArrowUpRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {experiment.description}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {experiment.concepts.map((concept) => (
                        <span
                          key={concept}
                          className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]"
                        >
                          {concept}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 border-t border-[var(--border)] pt-3 text-xs font-medium">
                      {isPreview ? (
                        <span className="text-[var(--accent)]">
                          Open interactive preview
                        </span>
                      ) : (
                        <span className="text-[var(--text-secondary)]">
                          In development · Not yet interactive
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </>
            );

            if (isPreview && experiment.href) {
              return (
                <a
                  key={experiment.id}
                  href={experiment.href}
                  className="group flex flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] transition-all hover:border-blue-300 hover:shadow-[0_12px_30px_-18px_rgba(37,99,235,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                >
                  {cardContent}
                </a>
              );
            }

            return (
              <article
                key={experiment.id}
                className="group flex flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] opacity-95"
              >
                {cardContent}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
