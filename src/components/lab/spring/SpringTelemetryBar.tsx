import type { SpringPredictions, SpringState } from "@/lib/physics/spring";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface SpringTelemetryBarProps {
  readonly predictions: SpringPredictions;
  readonly currentState: SpringState;
}

export function SpringTelemetryBar({
  predictions,
  currentState,
}: SpringTelemetryBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Predicted motion */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            Predicted motion
          </h2>
          <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-secondary)]">
            c<sub>c</sub> = {formatScientific(predictions.criticalDamping, 2)} N·s/m
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">ω₀</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.naturalOmega, 2)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">rad/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">T₀</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.naturalPeriod, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">f₀</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.naturalFrequency, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">Hz</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {predictions.dampedPeriod !== null ? (
                <>
                  T<sub>d</sub>
                </>
              ) : (
                "Decay τ"
              )}
            </div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {predictions.dampedPeriod !== null
                ? `${formatScientific(predictions.dampedPeriod, 3)} s`
                : predictions.decayTimeConstant !== null
                ? `${formatScientific(predictions.decayTimeConstant, 2)} s`
                : "—"}
            </div>
          </div>
        </div>
      </div>

      {/* Live telemetry */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-7">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Live telemetry
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2.5 sm:grid-cols-6">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">x</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.displacement, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">v</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.velocity)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">a</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.acceleration)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s²</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Fₛ</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.springForce)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">N</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              F<sub>d</sub>
            </div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.dampingForce)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">N</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Fₙₑₜ</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.netForce)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">N</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
