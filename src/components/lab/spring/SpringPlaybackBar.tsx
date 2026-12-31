"use client";

import { ArrowRightToLine, Pause, Play, Repeat, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";

interface SpringPlaybackBarProps {
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly duration: number;
  readonly completedCycles: number;
  readonly isOscillatory: boolean;
  readonly isStationary: boolean;
  readonly playbackSpeed: PlaybackSpeed;
  readonly loop: boolean;
  readonly hasValidationError: boolean;
  readonly onRelease: () => void;
  readonly onPause: () => void;
  readonly onResume: () => void;
  readonly onReplay: () => void;
  readonly onReset: () => void;
  readonly onSeek: (time: number) => void;
  readonly onEquilibriumSeek?: () => void;
  readonly onToggleLoop: () => void;
  readonly onSpeedChange: (speed: PlaybackSpeed) => void;
  readonly onAdjustParameters?: () => void;
}

export function SpringPlaybackBar({
  status,
  elapsedTime,
  duration,
  completedCycles,
  isOscillatory,
  isStationary,
  playbackSpeed,
  loop,
  hasValidationError,
  onRelease,
  onPause,
  onResume,
  onReplay,
  onReset,
  onSeek,
  onEquilibriumSeek,
  onToggleLoop,
  onSpeedChange,
  onAdjustParameters,
}: SpringPlaybackBarProps) {
  const progressPct = duration > 0 ? Math.min(100, (elapsedTime / duration) * 100) : 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
      <div className="mb-3">
        {isStationary ? (
          <div className="rounded-[10px] border border-slate-200 bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text-secondary)]">
            <strong className="font-semibold text-[var(--text-primary)]">Stationary equilibrium</strong> — the mass remains at rest because both x₀ and v₀ are zero. Drag the mass or adjust a parameter to begin.
          </div>
        ) : (
          <>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <label htmlFor="spring-timeline" className="font-medium text-[var(--text-primary)]">
                Observation timeline
              </label>
              <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{formatScientific(elapsedTime)} s</strong> /{" "}
                {formatScientific(duration)} s ({progressPct.toFixed(0)}%)
                {isOscillatory && (
                  <>
                    {" "}
                    · <strong className="text-[var(--text-primary)]">{completedCycles}</strong>{" "}
                    {completedCycles === 1 ? "cycle" : "cycles"}
                  </>
                )}
              </span>
            </div>

            <input
              id="spring-timeline"
              type="range"
              min={0}
              max={duration <= 0 ? 1 : duration}
              step={duration <= 0 ? 1 : Math.max(duration / 500, 0.005)}
              value={duration <= 0 ? 0 : Math.min(elapsedTime, duration)}
              disabled={duration <= 0}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] disabled:opacity-50"
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {status === "running" ? (
            <Button variant="primary" size="sm" onClick={onPause} className="min-w-[100px]">
              <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Pause
            </Button>
          ) : status === "paused" ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onResume}
              disabled={hasValidationError || isStationary}
              className="min-w-[100px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Resume
            </Button>
          ) : status === "completed" ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onReplay}
              disabled={hasValidationError || isStationary}
              className="min-w-[100px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Replay
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={onRelease}
              disabled={hasValidationError || isStationary}
              className="min-w-[100px]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Release
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={onReset}
            disabled={status === "ready" && elapsedTime === 0}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onEquilibriumSeek}
            disabled={!onEquilibriumSeek || !isOscillatory || isStationary}
            title={
              isOscillatory
                ? "Seek to next equilibrium crossing (x = 0)"
                : "Not applicable for non-oscillatory damping"
            }
          >
            <ArrowRightToLine className="h-3.5 w-3.5" aria-hidden="true" />
            Equilibrium
          </Button>

          {isOscillatory && (
            <button
              type="button"
              onClick={onToggleLoop}
              aria-pressed={loop}
              className={`inline-flex h-8 items-center gap-1 rounded-[10px] border px-2.5 text-xs font-medium transition-colors ${
                loop
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              Loop
            </button>
          )}

          {onAdjustParameters && (
            <button
              type="button"
              onClick={onAdjustParameters}
              className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Parameters
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Playback speed"
          className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-0.5"
        >
          {PLAYBACK_SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === playbackSpeed}
              onClick={() => onSpeedChange(s)}
              className={`rounded-md px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium tabular-nums ${
                s === playbackSpeed
                  ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
