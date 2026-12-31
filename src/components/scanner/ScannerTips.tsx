"use client";

import { useState } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";

const tips = [
  "Use a clear, well-lit photograph on flat paper.",
  "Include the complete trajectory and launch point.",
  "Write numerical values and units clearly (e.g. 20 m/s, 45°).",
  "Avoid strong shadows, glare, or tilted angles.",
  "Crop out unrelated background details before preparing.",
];

export function ScannerTips() {
  const [open, setOpen] = useState(false);

  return (
    <aside className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="scanner-tips-body"
        className="flex w-full items-center justify-between px-5 py-3.5 text-left lg:pointer-events-none"
      >
        <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
          For better results
        </h2>
        <ChevronDown
          className={`h-4 w-4 text-[var(--text-secondary)] transition-transform lg:hidden ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        id="scanner-tips-body"
        className={`${open ? "block" : "hidden"} border-t border-[var(--border)] px-5 pb-5 pt-4 lg:block`}
      >
        {/* Minimal original sketch framing example */}
        <div className="mb-4 overflow-hidden rounded-[10px] border border-[var(--border)] bg-[#F8FAFC] p-3">
          <svg
            viewBox="0 0 240 108"
            fill="none"
            className="h-auto w-full"
            role="img"
            aria-label="Example sketch framing showing a projectile arc with clearly labeled velocity, angle, and height inside the margins"
          >
            <rect x="8" y="8" width="224" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeDasharray="4 4" />
            <line x1="28" y1="84" x2="210" y2="84" stroke="#0F172A" strokeWidth="1.5" />
            <path d="M 32 84 Q 118 -4 202 84" stroke="#2563EB" strokeWidth="1.75" strokeDasharray="5 4" fill="none" />
            <line x1="32" y1="84" x2="66" y2="48" stroke="#0D9488" strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="32" cy="84" r="3" fill="#F97316" />
            <text x="58" y="42" fill="#0F172A" fontSize="9.5" fontFamily="var(--font-mono)">v₀ = 20 m/s</text>
            <text x="64" y="76" fill="#0D9488" fontSize="9.5" fontFamily="var(--font-mono)">θ = 45°</text>
            <text x="120" y="34" fill="#64748B" fontSize="8.5" fontFamily="var(--font-mono)" textAnchor="middle">H max</text>
          </svg>
        </div>

        <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {tips.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--scientific)]" aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
            Private on-device processing
          </div>
          <p className="mt-1 leading-relaxed">
            Image preparation happens on your device. No photos are uploaded or stored in this step.
          </p>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          Supported formats: JPEG, PNG, WebP (up to 10 MB, 24 MP max). Supports projectile motion, free fall, simple pendulums, and horizontal spring-mass systems.
        </p>
      </div>
    </aside>
  );
}
