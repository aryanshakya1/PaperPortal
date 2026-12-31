import type { SpringEnergy } from "@/lib/physics/spring";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface SpringEnergyBarProps {
  readonly energy: SpringEnergy;
}

export function SpringEnergyBar({ energy }: SpringEnergyBarProps) {
  const ref = energy.initial;
  const kePct = ref > 1e-12 ? Math.min(100, Math.max(0, (energy.kinetic / ref) * 100)) : 0;
  const pePct = ref > 1e-12 ? Math.min(100, Math.max(0, (energy.potential / ref) * 100)) : 0;
  const dissPct = ref > 1e-12 ? Math.min(100, Math.max(0, (energy.dissipated / ref) * 100)) : 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Energy accounting (E<sub>0</sub> = KE + PE + E<sub>diss</sub>)
        </h2>
        <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[var(--text-primary)]">
          E<sub>0</sub>: {formatScientific(energy.initial, 3)} J
          {energy.dissipatedPower > 1e-5 && (
            <span className="ml-2 font-normal text-[var(--text-secondary)]">
              · P<sub>diss</sub>: {formatScientific(energy.dissipatedPower, 3)} W
            </span>
          )}
        </span>
      </div>

      {/* Stacked bar */}
      <div
        className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label={
          ref <= 1e-12
            ? "Zero initial energy at stationary equilibrium."
            : `Kinetic ${kePct.toFixed(0)}%, elastic potential ${pePct.toFixed(0)}%, dissipated thermal ${dissPct.toFixed(0)}%.`
        }
      >
        <div className="h-full bg-[#3B82F6] transition-[width] duration-75" style={{ width: `${kePct}%` }} />
        <div className="h-full bg-[#14B8A6] transition-[width] duration-75" style={{ width: `${pePct}%` }} />
        <div className="h-full bg-[#F97316] transition-[width] duration-75" style={{ width: `${dissPct}%` }} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#3B82F6]" aria-hidden="true" />
            Kinetic (KE)
          </span>
          <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
            {formatScientific(energy.kinetic, 3)} J
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#14B8A6]" aria-hidden="true" />
            Elastic (PE)
          </span>
          <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
            {formatScientific(energy.potential, 3)} J
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" aria-hidden="true" />
            Dissipated (thermal)
          </span>
          <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
            {formatScientific(energy.dissipated, 3)} J
          </span>
        </div>
      </div>
    </div>
  );
}
