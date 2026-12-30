import type { ProjectileEnergy } from "@/lib/physics";
import {
  calculateEnergyDistribution,
  formatScientific,
} from "@/lib/lab/projectile-lab";

interface EnergyDistributionProps {
  readonly energy: ProjectileEnergy;
  readonly initialMechanicalEnergy: number;
}

export function EnergyDistribution({
  energy,
  initialMechanicalEnergy,
}: EnergyDistributionProps) {
  const dist = calculateEnergyDistribution(energy, initialMechanicalEnergy);

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Mechanical energy distribution
        </h2>
        <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[var(--text-primary)]">
          Total: {formatScientific(energy.total)} J
        </span>
      </div>

      {/* Stacked distribution bar */}
      <div
        className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label={`Kinetic energy ${formatScientific(energy.kinetic)} joules (${dist.kineticPercent.toFixed(0)}%), potential energy ${formatScientific(energy.potential)} joules (${dist.potentialPercent.toFixed(0)}%), total ${formatScientific(energy.total)} joules.`}
      >
        <div
          className="h-full bg-[#3B82F6] transition-[width] duration-75"
          style={{ width: `${dist.kineticPercent}%` }}
        />
        <div
          className="h-full bg-[#14B8A6] transition-[width] duration-75"
          style={{ width: `${dist.potentialPercent}%` }}
        />
      </div>

      {/* Text labels and exact values (color-independent) */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#3B82F6]" aria-hidden="true" />
            Kinetic (KE)
          </span>
          <span
            data-testid="lab-ke"
            className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]"
          >
            {formatScientific(energy.kinetic)} J
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#14B8A6]" aria-hidden="true" />
            Potential (PE)
          </span>
          <span
            data-testid="lab-pe"
            className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]"
          >
            {formatScientific(energy.potential)} J
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs">
          <span className="text-[var(--text-secondary)]">Reference (E₀)</span>
          <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
            {formatScientific(initialMechanicalEnergy)} J
          </span>
        </div>
      </div>
    </div>
  );
}
