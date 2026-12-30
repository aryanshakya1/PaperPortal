import { SAMPLE_SKETCHES, type SampleSketchConfig } from "@/config/sample-sketches";

interface SampleSketchesProps {
  readonly disabled?: boolean;
  readonly onSelect: (sample: SampleSketchConfig) => void;
}

export function SampleSketches({ disabled = false, onSelect }: SampleSketchesProps) {
  return (
    <section aria-labelledby="sample-sketches-heading" className="mt-8 border-t border-[var(--border)] pt-7">
      <div className="mb-4">
        <h2
          id="sample-sketches-heading"
          className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]"
        >
          Try a sample sketch
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Load an original notebook diagram through the exact same local editor and preparation pipeline.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SAMPLE_SKETCHES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(sample)}
            className="group flex flex-col overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)] text-left transition-all hover:border-blue-300 hover:shadow-[0_10px_24px_-16px_rgba(37,99,235,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60"
          >
            <div className="aspect-[14/10] w-full overflow-hidden border-b border-[var(--border)] bg-[#FBF9F4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sample.imagePath}
                alt={`${sample.title} handwritten physics diagram`}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex flex-1 flex-col p-3.5">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {sample.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {sample.description}
              </p>
              <div className="mt-auto pt-2.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent)]">
                {sample.labelsSummary}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
