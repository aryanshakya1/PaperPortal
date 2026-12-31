import { Camera, ScanLine, SlidersHorizontal } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Capture a diagram.",
    description:
      "Upload a handwritten physics sketch or snap a photo with your camera right from the browser.",
    availability: "Scanner ready",
    icon: Camera,
    live: true,
  },
  {
    number: "02",
    title: "Recognize the physics.",
    description:
      "A multimodal AI model will identify supported diagrams and extract physical parameters for you to review and confirm.",
    availability: "AI recognition live",
    icon: ScanLine,
    live: true,
  },
  {
    number: "03",
    title: "Explore the simulation.",
    description:
      "Deterministic mathematical engines let you adjust variables, inspect live measurements, and understand the equations.",
    availability: "Projectile lab live",
    icon: SlidersHorizontal,
    live: true,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-[var(--border)] bg-[var(--bg)] py-14 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              How it works
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
              PaperPortal connects the clarity of a hand-drawn diagram with the
              precision of deterministic simulation engines.
            </p>
          </div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Powered by Google Gemini &amp; deterministic physics
          </p>
        </div>

        {/* Connected process track */}
        <div className="relative mt-10">
          <div
            className="absolute left-0 right-0 top-[26px] hidden h-px bg-[var(--border)] lg:block"
            aria-hidden="true"
          />

          <ol className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-10">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.number} className="relative flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="relative z-10 inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
                      <Icon
                        className="h-5 w-5 text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-wider text-[var(--text-secondary)]">
                      STEP {step.number}
                    </span>
                  </div>

                  <h3 className="mt-5 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.description}
                  </p>

                  <div className="mt-4">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium ${
                        step.live
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {step.availability}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
