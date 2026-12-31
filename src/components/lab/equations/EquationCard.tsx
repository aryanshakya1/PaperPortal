import type { EquationEntry } from "@/lib/discovery/equations";
import { MathExpression } from "@/components/lab/equations/MathExpression";

export function EquationCard({ entry }: { readonly entry: EquationEntry }) {
  return (
    <article className="flex flex-col rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
          {entry.title}
        </h3>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
            entry.isInstantaneous
              ? "border-sky-200 bg-sky-50 text-sky-800"
              : "border-slate-200 bg-slate-100 text-slate-600"
          }`}
        >
          {entry.isInstantaneous ? "Live (t)" : "Flight"}
        </span>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
        {entry.description}
      </p>

      <div className="mt-3 space-y-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg)]/70 p-3 text-sm text-[var(--text-primary)]">
        <div className="overflow-x-auto py-0.5">
          <MathExpression latex={entry.symbolicLatex} />
        </div>
        <div className="overflow-x-auto border-t border-[var(--border)] pt-2 text-[13px] text-[var(--text-secondary)]">
          <MathExpression latex={entry.substitutionLatex} />
        </div>
        <div className="overflow-x-auto border-t border-[var(--border)] pt-2 font-semibold text-[var(--accent)]">
          <MathExpression latex={entry.resultLatex} />
        </div>
      </div>

      {entry.assumptionNote && (
        <p className="mt-2 text-[11px] leading-snug text-[var(--text-secondary)]">
          {entry.assumptionNote}
        </p>
      )}
    </article>
  );
}
