"use client";

import { ArrowDownToLine, Pause, Play, Repeat, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";

interface PendulumPlaybackBarProps {
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly duration: number;
  readonly nonlinearPeriod: number;
  readonly completedCycles: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly loop: boolean;
  readonly isStationary: boolean;
  readonly hasValidationError: boolean;
  readonly onRelease: () => void;
  readonly onPause: () => void;
  readonly onResume: () => void;
  readonly onReplay: () => void;
  readonly onReset: () => void;
  readonly onSeek: (time: number) => void;
  readonly onLowestPoint: () => void;
  readonly onToggleLoop: () => void;
  readonly onSpeedChange: (speed: PlaybackSpeed) => void;
  readonly onAdjustParameters?: () => void;
}

export function PendulumPlaybackBar({
  status,
  elapsedTime,
  duration,
  nonlinearPeriod,
  completedCycles,
  playbackSpeed,
  loop,
  isStationary,
  hasValidationError,
  onRelease,
  onPause,
  onResume,
  onReplay,
  onReset,
  onSeek,
  onLowestPoint,
  onToggleLoop,
  onSpeedChange,
  onAdjustParameters,
}: PendulumPlaybackBarProps) {
  const progressPct = duration > 0 ? Math.min(100, (elapsedTime / duration) * 100) : 0;

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
      {/* Timeline scrubber */}
      <div className="mb-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <label htmlFor="pendulum-timeline" className="font-medium text-[var(--text-primary)]">
            Observation timeline (5 ideal cycles)
          </label>
          <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{formatScientific(elapsedTime)} s</strong> /{" "}
            {formatScientific(duration)} s ({progressPct.toFixed(0)}%) ·{" "}
            <strong className="text-[var(--text-primary)]">{completedCycles}</strong>{" "}
            {completedCycles === 1 ? "cycle" : "cycles"}
          </span>
        </div>

        <input
          id="pendulum-timeline"
          type="range"
          min={0}
          max={duration <= 0 ? 1 : duration}
          step={duration <= 0 ? 1 : Math.max(duration / 500, 0.005)}
          value={duration <= 0 ? 0 : Math.min(elapsedTime, duration)}
          disabled={isStationary || duration <= 0}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] disabled:opacity-50"
        />
      </div>

      {/* Action buttons */}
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
            onClick={onLowestPoint}
            disabled={isStationary || nonlinearPeriod <= 0}
            title="Seek to the next equilibrium (lowest point) crossing"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
            Lowest point
          </Button>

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
