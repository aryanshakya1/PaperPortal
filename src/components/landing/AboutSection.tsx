import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export function AboutSection() {
  return (
    <section
      id="about"
      className="scroll-mt-20 bg-[var(--surface)] py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--sim-bg)] px-6 py-10 sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-12">
          {/* Subtle scientific hairline accent */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-500/60 to-transparent"
            aria-hidden="true"
          />

          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium uppercase tracking-[0.08em] text-sky-400">
              About PaperPortal
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Physics makes more sense when you can experiment.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-300 sm:text-base">
              PaperPortal helps students move from static diagrams to interactive
              exploration, making scientific ideas easier to see, test and
              understand.
            </p>
          </div>

          <div className="mt-7 shrink-0 lg:mt-0">
            <ButtonLink href="#simulation-preview" variant="simPrimary" size="lg">
              Try the interactive preview
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
