'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight, ShieldCheck, TrendingUp } from 'lucide-react';
import { FORMAT_COMPACT_INR, FORMAT_INR } from '@/lib/personas';
import type { EnginePlan, ScenarioResult } from '@/lib/types';
import { TiltGlassCard } from './TiltGlassCard';

interface GlidePathChartsProps {
  plan: EnginePlan;
  activeScenario: ScenarioResult | null;
  scrubMonth: number;
  onScrubMonth: (m: number) => void;
}

export function GlidePathCharts({
  plan,
  activeScenario,
  scrubMonth,
  onScrubMonth,
}: GlidePathChartsProps) {
  const safeMonth = Math.min(Math.max(0, scrubMonth), plan.goal.timelineMonths);

  const combinedData = useMemo(() => {
    const base = plan.glidePath;
    const after = activeScenario?.after.glidePath;
    return base.map((pt, i) => ({
      month: pt.month,
      label: pt.label,
      savingsPct: after?.[i]?.savingsPct ?? pt.savingsPct,
      debtPct: after?.[i]?.debtPct ?? pt.debtPct,
      equityPct: after?.[i]?.equityPct ?? pt.equityPct,
      beforeTotal: pt.totalValue,
      afterTotal: after?.[i]?.totalValue ?? pt.totalValue,
      targetPath:
        after?.[i] && activeScenario
          ? Math.round(
              plan.goal.initialSavings +
                ((activeScenario.after.targetCost - plan.goal.initialSavings) * pt.month) /
                  plan.goal.timelineMonths
            )
          : pt.targetPath,
      invested: after?.[i]?.invested ?? pt.invested,
      eventTag: after?.[i]?.eventTag,
    }));
  }, [plan, activeScenario]);

  const activePoint = combinedData[safeMonth] ?? combinedData[0];
  const displayTarget = activeScenario ? activeScenario.after.targetCost : plan.targetCost;

  return (
    <div className="space-y-5">
      {/* Interactive Month Scrubber Header */}
      <TiltGlassCard className="p-4 sm:p-5" maxTilt={2.2}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/15">
              <ArrowLeftRight className="h-5 w-5 text-violet-300" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Interactive Glide-Path Scrubber{' '}
                <span className="ml-1.5 kbd-cap">←</span>{' '}
                <span className="kbd-cap">→</span>
              </h3>
              <p className="text-xs text-slate-400">
                Scrub any month from M0 to M{plan.goal.timelineMonths} with cursor or Arrow keys to inspect de-risking
              </p>
            </div>
          </div>

          <div className="flex-1 max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-violet-200">Inspecting Month {safeMonth}</span>
              <span className="text-[#00D09C]">
                {FORMAT_INR(activePoint.afterTotal)}
                {activePoint.eventTag ? ` • ${activePoint.eventTag}` : ''}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={plan.goal.timelineMonths}
              value={safeMonth}
              onChange={(e) => onScrubMonth(Number(e.target.value))}
              aria-label="Inspect glide path month"
              className="goal-slider"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5">
              <p className="text-[10px] font-mono text-emerald-300">SAVINGS</p>
              <p className="text-sm font-bold text-white font-mono">{activePoint.savingsPct}%</p>
            </div>
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-1.5">
              <p className="text-[10px] font-mono text-sky-300">DEBT</p>
              <p className="text-sm font-bold text-white font-mono">{activePoint.debtPct}%</p>
            </div>
            <div className="rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-1.5">
              <p className="text-[10px] font-mono text-violet-300">EQUITY</p>
              <p className="text-sm font-bold text-white font-mono">{activePoint.equityPct}%</p>
            </div>
          </div>
        </div>
      </TiltGlassCard>

      {/* Side-by-Side Interactive Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Chart 1: Allocation Glide Path (Stacked Area) */}
        <TiltGlassCard className="p-5" maxTilt={2}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-violet-300">
                Auto De-Risking Curve
              </p>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00D09C]" />
                Asset-Class Glide Path (M0 → M{plan.goal.timelineMonths})
              </h3>
            </div>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono text-emerald-200">
              EQ → 0% at finish
            </span>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={combinedData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSav" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D09C" stopOpacity={0.75} />
                    <stop offset="95%" stopColor="#00D09C" stopOpacity={0.18} />
                  </linearGradient>
                  <linearGradient id="gradDebt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.7} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.15} />
                  </linearGradient>
                  <linearGradient id="gradEq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#A78BFA', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(168,85,247,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(12, 6, 26, 0.94)',
                    border: '1px solid rgba(168,85,247,0.38)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#fff',
                  }}
                  formatter={(value: number, name: string) => [`${value}%`, name]}
                />
                <ReferenceLine
                  x={`M${safeMonth}`}
                  stroke="#FFFFFF"
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="savingsPct"
                  name="Savings (3%)"
                  stackId="1"
                  stroke="#00D09C"
                  fill="url(#gradSav)"
                />
                <Area
                  type="monotone"
                  dataKey="debtPct"
                  name="Debt MF (7%)"
                  stackId="1"
                  stroke="#38BDF8"
                  fill="url(#gradDebt)"
                />
                <Area
                  type="monotone"
                  dataKey="equityPct"
                  name="Equity MF (Hypothetical)"
                  stackId="1"
                  stroke="#A855F7"
                  fill="url(#gradEq)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </TiltGlassCard>

        {/* Chart 2: Projected Corpus Before vs After vs Inflation Target */}
        <TiltGlassCard className="p-5" maxTilt={2}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-300">
                Annual Compounding Trajectory
              </p>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-300" />
                Corpus vs. Inflation Target ({FORMAT_COMPACT_INR(displayTarget)})
              </h3>
            </div>
            {activeScenario && (
              <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-mono text-violet-100">
                Before vs After
              </span>
            )}
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={combinedData} margin={{ top: 8, right: 10, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCorpus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D09C" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00D09C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#A78BFA', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(168,85,247,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => FORMAT_COMPACT_INR(v)}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(12, 6, 26, 0.94)',
                    border: '1px solid rgba(168,85,247,0.38)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#fff',
                  }}
                  formatter={(value: number, name: string) => [FORMAT_INR(value), name]}
                />
                <ReferenceLine
                  y={displayTarget}
                  stroke="#F59E0B"
                  strokeDasharray="6 4"
                  label={{
                    value: `Target ${FORMAT_COMPACT_INR(displayTarget)}`,
                    position: 'insideTopRight',
                    fill: '#FCD34D',
                    fontSize: 10,
                  }}
                />
                <ReferenceLine
                  x={`M${safeMonth}`}
                  stroke="#FFFFFF"
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="afterTotal"
                  name={activeScenario ? 'After Action Corpus' : 'Glide-Path Corpus'}
                  stroke="#00D09C"
                  strokeWidth={2.5}
                  fill="url(#gradCorpus)"
                />
                {activeScenario && (
                  <Line
                    type="monotone"
                    dataKey="beforeTotal"
                    name="Baseline (Before)"
                    stroke="#A855F7"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="invested"
                  name="Principal Invested"
                  stroke="#64748B"
                  strokeWidth={1.6}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </TiltGlassCard>
      </div>

      {/* Month-by-Month Glide Path Projection Table */}
      <TiltGlassCard className="p-5 overflow-hidden" maxTilt={1.2}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-violet-300">
              Audit-Ready Projection Ledger
            </p>
            <h3 className="text-base font-bold text-white">
              Month-by-Month Glide Path Table (Annual Compounding)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Click any row to highlight month • Excludes tax / fees / exit loads
          </span>
        </div>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-xs font-mono">
            <thead className="sticky top-0 bg-[#120926] text-[10px] uppercase tracking-wider text-violet-300">
              <tr>
                <th className="px-3 py-2.5">Month</th>
                <th className="px-3 py-2.5">SIP</th>
                <th className="px-3 py-2.5">Savings %</th>
                <th className="px-3 py-2.5">Debt %</th>
                <th className="px-3 py-2.5">Equity %</th>
                <th className="px-3 py-2.5 text-right">Invested</th>
                <th className="px-3 py-2.5 text-right">Projected Corpus</th>
                <th className="px-3 py-2.5">Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {(activeScenario ? activeScenario.after.glidePath : plan.glidePath).map((row) => {
                const isActive = row.month === safeMonth;
                return (
                  <tr
                    key={row.month}
                    onClick={() => onScrubMonth(row.month)}
                    className={`cursor-pointer transition ${
                      isActive
                        ? 'bg-violet-500/20 text-white'
                        : 'hover:bg-white/[0.04] text-slate-300'
                    }`}
                  >
                    <td className="px-3 py-2 font-semibold">
                      M{row.month}
                      {isActive && (
                        <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#00D09C]" />
                      )}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{FORMAT_INR(row.sipThisMonth)}</td>
                    <td className="px-3 py-2 text-emerald-300">{row.savingsPct}%</td>
                    <td className="px-3 py-2 text-sky-300">{row.debtPct}%</td>
                    <td className="px-3 py-2 text-violet-300">{row.equityPct}%</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-400">
                      {FORMAT_INR(row.invested)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-white">
                      {FORMAT_INR(row.totalValue)}
                    </td>
                    <td className="px-3 py-2">
                      {row.eventTag ? (
                        <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                          {row.eventTag}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </TiltGlassCard>
    </div>
  );
}
