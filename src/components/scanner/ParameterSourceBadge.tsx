import type { ParameterSource } from "@/lib/recognition/types";

const BADGE_STYLES: Readonly<Record<ParameterSource, { label: string; className: string }>> = {
  detected: {
    label: "Detected",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  inferred: {
    label: "Inferred",
    className: "border-blue-200 bg-blue-50 text-blue-800",
  },
  suggested: {
    label: "Suggested",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  uncertain: {
    label: "Uncertain",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  missing: {
    label: "Missing",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  edited: {
    label: "Edited",
    className: "border-violet-200 bg-violet-50 text-violet-800",
  },
};

export function ParameterSourceBadge({ source }: { readonly source: ParameterSource }) {
  const style = BADGE_STYLES[source];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}
