'use client';

import React, { useState } from 'react';
import {
  AlertOctagon,
  CalendarClock,
  CheckCircle2,
  MessageCircleHeart,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FORMAT_INR } from '@/lib/personas';
import type {
  AvatarId,
  GoalProfile,
  LanguageMode,
  TipFactCheckResult,
} from '@/lib/types';
import { TiltGlassCard } from './TiltGlassCard';

interface TipFactCheckerProps {
  goal: GoalProfile;
  lang: LanguageMode;
  xrayMode: boolean;
  onTipChecked: (result: TipFactCheckResult) => void;
  onOpenAvatar: (avatarId: AvatarId, seedPrompt: string) => void;
}

const SAMPLE_FORWARDS = [
  'Market crash coming! Move bike money to FD right now!',
  'Bro put 100% into small-cap equity reel for high return in 2 years!',
  'Stop your SIP during dip and wait for the bottom!',
  'F&O options guaranteed 2x jackpot — double your bike money fast!',
];

export function TipFactChecker({
  goal,
  lang,
  xrayMode,
  onTipChecked,
  onOpenAvatar,
}: TipFactCheckerProps) {
  const [claim, setClaim] = useState(SAMPLE_FORWARDS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TipFactCheckResult | null>(null);

  const runCheck = async (customClaim?: string) => {
    const text = (customClaim ?? claim).trim();
    if (!text) return;
    setClaim(text);
    setLoading(true);
    try {
      const res = await fetch('/api/check-tip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim: text, goal }),
      });
      const data = await res.json();
      if (data.result) {
        setResult(data.result);
        onTipChecked(data.result);
      }
    } finally {
      setLoading(false);
    }
  };

  const verdictBadgeClass =
    result?.verdictColor === 'rose'
      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
      : result?.verdictColor === 'amber'
        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
        : 'border-violet-400/50 bg-violet-500/20 text-violet-200';

  return (
    <TiltGlassCard className="p-5 sm:p-6 space-y-5" maxTilt={1.6}>
      <div
        data-xray="ai"
        className="flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-rose-200">
              <AlertOctagon className="h-3 w-3" />
              Anti-Panic Shield
            </span>
            {xrayMode && (
              <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[9px] font-mono text-emerald-200">
                AI LAYER: Claim Parser + Counter Narrative
              </span>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            WhatsApp Forward / Finfluencer Fact-Checker
          </h3>
          <p className="text-xs text-slate-400">
            Paste any viral forward or reel tip. GoalAI tests it against{' '}
            <strong className="text-white">{goal.personaName}&apos;s actual {goal.timelineMonths}-month {goal.goalName}</strong>{' '}
            timeline — never generic market advice.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenAvatar(
              result?.recommendedAvatar ?? 'yukti',
              `Check this tip for my ${goal.goalName}: "${claim}"`
            )
          }
          className="inline-flex items-center gap-2 self-start md:self-auto rounded-full border border-emerald-400/35 bg-emerald-500/12 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition cursor-pointer shrink-0"
        >
          <MessageCircleHeart className="h-4 w-4" />
          Talk to Yukti About This
        </button>
      </div>

      {/* Input + Check button */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={claim}
            onChange={(e) => setClaim(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runCheck();
            }}
            placeholder='Paste a tip (e.g., "Market crash coming, move bike money to FD!")'
            className="flex-1 rounded-2xl border border-violet-400/35 bg-[#070312]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00D09C] focus:outline-none transition"
          />
          <button
            type="button"
            onClick={() => runCheck()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl btn-violet-glow px-6 py-3 text-sm font-semibold text-white cursor-pointer shrink-0 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? 'Fact-Checking...' : 'Check This Tip'}
          </button>
        </div>

        {/* One-click WhatsApp forward presets */}
        <div className="flex flex-wrap gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 self-center mr-1">
            Viral Samples:
          </span>
          {SAMPLE_FORWARDS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runCheck(sample)}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-white transition cursor-pointer"
            >
              “{sample.slice(0, 38)}…”
            </button>
          ))}
        </div>
      </div>

      {/* Live Deterministic Fact-Check Verdict */}
      {result && (
        <div
          data-xray="math"
          className="rounded-2xl border border-violet-400/30 bg-[#0d061d]/90 p-4 sm:p-5 space-y-4 animate-avatar-enter"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold font-mono ${verdictBadgeClass}`}>
                <Sparkles className="h-3.5 w-3.5" />
                {result.verdict}
              </span>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono text-emerald-200">
                +10 Behavior Score Earned
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Goal Horizon Checked: {goal.timelineMonths} Months
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <p className="text-[10px] font-mono uppercase text-slate-400">If You Keep GoalAI Plan</p>
              <p className="mt-1 text-lg font-bold text-[#00D09C] tabular-nums">
                {FORMAT_INR(result.currentPlanCorpus)}
              </p>
              <p className="text-[11px] text-slate-400">Target date: {result.scheduledDeliveryDate}</p>
            </div>

            <div className="rounded-xl border border-rose-400/30 bg-rose-500/[0.08] p-3.5">
              <p className="text-[10px] font-mono uppercase text-rose-300">If You Follow This Tip</p>
              <p className="mt-1 text-lg font-bold text-rose-200 tabular-nums">
                {FORMAT_INR(result.tipPlanCorpus)}
              </p>
              <p className="text-[11px] text-rose-300/90 tabular-nums">
                Impact: {FORMAT_INR(result.corpusDiff)} vs plan
              </p>
            </div>

            <div className="rounded-xl border border-amber-400/30 bg-amber-500/[0.08] p-3.5">
              <p className="text-[10px] font-mono uppercase text-amber-300 flex items-center gap-1">
                <CalendarClock className="h-3 w-3" />
                Extra Wait Time
              </p>
              <p className="mt-1 text-lg font-bold text-amber-200">
                +{result.extraDaysDelay} days (~{result.extraMonthsDelay}m)
              </p>
              <p className="text-[11px] text-amber-200/80">
                {result.scheduledDeliveryDate} → {result.newDeliveryDate}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-100 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            {result.mathCounterArgument[lang]}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {result.deterministicChecks.map((chk) => (
              <span
                key={chk}
                className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-mono text-sky-200"
              >
                {chk}
              </span>
            ))}
          </div>

          <div
            data-xray="sebi"
            className="flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.06] px-3.5 py-2.5 text-[11px] text-rose-200/90"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{result.sebiGuardrailNote}</span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Anti-Panic Shield active
            </span>
          </div>
        </div>
      )}
    </TiltGlassCard>
  );
}
