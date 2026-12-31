"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  PendulumState,
  PendulumTrajectory,
} from "@/lib/physics/pendulum";
import { buildPendulumGraphData } from "@/lib/discovery/pendulum-graphs";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface PendulumGraphsWorkspaceProps {
  readonly trajectory: PendulumTrajectory;
  readonly currentState: PendulumState;
  readonly onSeek: (time: number) => void;
}

function formatAxisNum(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) < 1e-6) return "0";
  const n = Math.abs(val) >= 100 ? Math.round(val) : Number(val.toFixed(2));
  return Object.is(n, -0) ? "0" : String(n);
}

export function PendulumGraphsWorkspace({
  trajectory,
  currentState,
  onSeek,
}: PendulumGraphsWorkspaceProps) {
  const data = useMemo(
    () => buildPendulumGraphData(trajectory, 220),
    [trajectory]
  );

  const handleChartClick = (state: { activeLabel?: string | number } | null | undefined) => {
    const raw = state?.activeLabel;
    if (raw === undefined) return;
    const t = Number(raw);
    if (!Number.isFinite(t)) return;
    onSeek(Math.min(Math.max(t, 0), trajectory.duration));
  };

  const t = currentState.time;
  const isStationary = trajectory.predictions.isStationary;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <span>
          Click any graph to seek the shared timeline (generated directly from the RK4 nonlinear trajectory).
        </span>
        <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
          t = {formatScientific(t)} s
        </span>
      </div>

      {isStationary && (
        <div className="rounded-[12px] border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Release angle is 0° — the pendulum remains at rest. Drag the bob or set a nonzero angle to view oscillations over time.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1. Angle vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Angle vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Angular displacement θ(t) in degrees</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#2563EB]">
              {formatScientific(currentState.angleDeg, 1)}°
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val), 1)}°`, "Angle"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Line type="monotone" dataKey="angleDeg" name="Angle (°)" stroke="#2563EB" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Angular Velocity vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Angular Velocity vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Signed ω(t) in rad/s</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#0D9488]">
              ω {formatScientific(currentState.angularVelocity)} rad/s
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val))} rad/s`, "ω"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Line type="monotone" dataKey="angularVelocity" name="ω (rad/s)" stroke="#0D9488" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Mechanical Energy vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Energy vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Kinetic, potential, and total energy (J)</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#8B5CF6]">
              E {formatScientific(currentState.energy.total, 3)} J
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 1 : max * 1.12)]} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val), 3)} J`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="kineticEnergy" name="Kinetic (KE)" stroke="#3B82F6" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="potentialEnergy" name="Potential (PE)" stroke="#14B8A6" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="totalEnergy" name="Total (E)" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Speed vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Speed vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Bob speed v = L|ω| in m/s</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#D97706]">
              {formatScientific(currentState.speed)} m/s
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 1 : max * 1.1)]} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val))} m/s`, "Speed"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Line type="monotone" dataKey="speed" name="Speed (m/s)" stroke="#F59E0B" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
