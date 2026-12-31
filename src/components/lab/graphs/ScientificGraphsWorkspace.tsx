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
  ProjectileParameters,
  ProjectileState,
  ProjectileSummary,
} from "@/lib/physics";
import { buildScientificGraphData } from "@/lib/discovery/graph-data";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface ScientificGraphsWorkspaceProps {
  readonly parameters: ProjectileParameters;
  readonly summary: ProjectileSummary;
  readonly currentState: ProjectileState;
  readonly onSeek: (time: number) => void;
}

function formatAxisNum(val: number): string {
  if (!Number.isFinite(val)) return "0";
  if (Math.abs(val) < 1e-6) return "0";
  if (Math.abs(val) >= 100) {
    const n = Math.round(val);
    return Object.is(n, -0) ? "0" : String(n);
  }
  const n = Number(val.toFixed(2));
  return Object.is(n, -0) ? "0" : n.toString();
}

export function ScientificGraphsWorkspace({
  parameters,
  summary,
  currentState,
  onSeek,
}: ScientificGraphsWorkspaceProps) {
  const data = useMemo(
    () => buildScientificGraphData(parameters, 120),
    [parameters]
  );

  const handleChartClick = (state: { activeLabel?: string | number } | null | undefined) => {
    const raw = state?.activeLabel;
    if (raw === undefined) return;
    const t = Number(raw);
    if (!Number.isFinite(t)) return;
    onSeek(Math.min(Math.max(t, 0), summary.timeOfFlight));
  };

  const currentTime = currentState.time;
  const hasApex = summary.timeToApex > 1e-4 && summary.timeToApex < summary.timeOfFlight - 1e-4;
  const isZeroDuration = summary.timeOfFlight <= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <span>
          Click any graph to seek the simulation timeline (all charts share physical time <strong className="text-[var(--text-primary)]">t</strong>).
        </span>
        <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
          t = {formatScientific(currentTime)} s
        </span>
      </div>

      {isZeroDuration && (
        <div className="rounded-[12px] border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          This configuration has 0.00 s flight duration (immediate ground contact). Increase initial velocity or height to view curves over time.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1. Height vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Height vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Vertical position y(t) in metres</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#2563EB]">
              {formatScientific(currentState.position.y)} m
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 1 : max * 1.1)]} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val))} m`, "Height"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                {hasApex && <ReferenceLine x={summary.timeToApex} stroke="#0D9488" strokeDasharray="4 4" />}
                <ReferenceLine x={currentTime} stroke="#F97316" strokeWidth={2} />
                <Line type="monotone" dataKey="y" name="Height (m)" stroke="#2563EB" strokeWidth={2.25} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Velocity vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Velocity vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Constant vₓ and signed vᵧ in m/s</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#0D9488]">
              vᵧ {formatScientific(currentState.velocity.y)} m/s
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={currentTime} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val))} m/s`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="vx" name="vₓ (horizontal)" stroke="#2563EB" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="vy" name="vᵧ (vertical)" stroke="#0D9488" strokeWidth={2.25} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="speed" name="Speed" stroke="#F59E0B" strokeWidth={1.75} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Energy vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Energy vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Kinetic, potential, and conserved total energy (J)</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#8B5CF6]">
              E {formatScientific(currentState.energy.total, 1)} J
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 10 : max * 1.12)]} />
                <ReferenceLine x={currentTime} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val))} J`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="kineticEnergy" name="Kinetic (KE)" stroke="#3B82F6" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="potentialEnergy" name="Potential (PE)" stroke="#14B8A6" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="totalEnergy" name="Total (E)" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Horizontal Distance vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Horizontal Distance vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Linear x(t) under zero horizontal acceleration</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#2563EB]">
              {formatScientific(currentState.position.x)} m
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleChartClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={formatAxisNum} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 1 : max * 1.1)]} />
                <ReferenceLine x={currentTime} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val))} m`, "Distance"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Line type="monotone" dataKey="x" name="Distance (m)" stroke="#0D9488" strokeWidth={2.25} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
