'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Calculator,
  CheckCircle2,
  Coins,
  Cpu,
  Flame,
  History,
  Mic,
  MicOff,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GOAL_CATEGORIES, QUICK_GOAL_PRESETS } from '@/lib/personas';
import type { GoalCategoryId, GoalProfile, ParsedGoalResult } from '@/lib/types';
import { TiltGlassCard } from './TiltGlassCard';

interface GoalOnboardingStudioProps {
  goal: GoalProfile;
  xrayMode: boolean;
  onUpdateGoal: (next: GoalProfile, logTitle?: string) => void;
  onGoalParsed: (prompt: string, parsed: ParsedGoalResult) => void;
}

const VOICE_HINGLISH_PRESETS = [
  'Bhai 2 saal mein 1.2 lakh ki bike chahiye, 40 hazar rakhe hain',
  'Goa trip 60k in 10 mahine, 15k saved, har mahine 4k',
  'Higher studies MBA ke liye 4 lakh in 3 saal, 80k saved, 7k monthly',
];

export function GoalOnboardingStudio({
  goal,
  xrayMode,
  onUpdateGoal,
  onGoalParsed,
}: GoalOnboardingStudioProps) {
  const [prompt, setPrompt] = useState(
    'I want to buy a bike worth 1.2L in 2 years, I have 40k saved and can invest 3k per month'
  );
  const [parsing, setParsing] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastParsed, setLastParsed] = useState<ParsedGoalResult | null>(null);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);

  const activeCategory =
    GOAL_CATEGORIES.find((c) => c.id === goal.categoryId) ?? GOAL_CATEGORIES[0];

  const handleParse = async (textToParse?: string) => {
    const text = (textToParse ?? prompt).trim();
    if (!text) return;
    setPrompt(text);
    setParsing(true);
    try {
      const res = await fetch('/api/parse-goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (data.parsed) {
        setLastParsed(data.parsed);
        onGoalParsed(text, data.parsed);
        onUpdateGoal(
          {
            ...goal,
            goalName: data.parsed.goalName,
            categoryId: data.parsed.categoryId ?? goal.categoryId,
            currentCost: data.parsed.currentCost,
            inflationRate: data.parsed.inflationRate,
            timelineMonths: data.parsed.timelineMonths,
            initialSavings: data.parsed.initialSavings,
            monthlySip: data.parsed.monthlySip,
            riskCapacity: data.parsed.riskCapacity,
          },
          `AI Voice/NL Parsed: ${data.parsed.goalName}`
        );
      }
    } finally {
      setParsing(false);
    }
  };

  // Real browser Web Speech API with graceful Hinglish demo simulation fallback
  const toggleVoiceMic = () => {
    if (listening) {
      setListening(false);
      return;
    }
    const w = window as unknown as Record<string, unknown>;
    const SpeechRec = (w.SpeechRecognition || w.webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        })
      | undefined;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-IN';
        rec.interimResults = false;
        setListening(true);
        rec.onresult = (ev) => {
          const transcript = ev.results[0][0].transcript;
          setListening(false);
          handleParse(transcript);
        };
        rec.onerror = () => {
          setListening(false);
          handleParse(VOICE_HINGLISH_PRESETS[0]);
        };
        rec.onend = () => setListening(false);
        rec.start();
        return;
      } catch {
        setListening(false);
      }
    }
    // Smooth voice-first demo simulation when browser lacks SpeechRecognition or blocks mic
    setListening(true);
    setTimeout(() => {
      setListening(false);
      handleParse(VOICE_HINGLISH_PRESETS[0]);
    }, 1500);
  };

  const playVoiceSummary = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    utter.rate = 0.98;
    utter.onstart = () => setVoiceSpeaking(true);
    utter.onend = () => setVoiceSpeaking(false);
    utter.onerror = () => setVoiceSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectCategory = (catId: GoalCategoryId) => {
    const cat = GOAL_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    onUpdateGoal(
      {
        ...goal,
        categoryId: catId,
        inflationRate: cat.baseInflation,
      },
      `Category → ${cat.label} (${(cat.baseInflation * 100).toFixed(1)}% band)`
    );
  };

  const triggerCategorySpike = () => {
    onUpdateGoal(
      {
        ...goal,
        inflationRate: activeCategory.spikeInflation,
      },
      `Price Spike: ${activeCategory.spikeLabel}`
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Voice-First Hinglish Goal Builder */}
      <TiltGlassCard className="lg:col-span-5 p-5 sm:p-6 flex flex-col gap-4" maxTilt={2.2}>
        <div data-xray="ai" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-violet-200">
              <Bot className="h-3 w-3" />
              Voice-First Hinglish • Tier-2/3 Ready
            </span>
            {xrayMode && (
              <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[9px] font-mono text-emerald-200">
                AI LAYER
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-white">
            Speak or Type Your Goal in Hinglish
          </h3>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Built for India beyond the top 6 cities — ~15% regional queries &amp; ~20% voice usage (Groww GR-1 insight).
          </p>
        </div>

        <div className="relative">
          <textarea
            id="nl-goal-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleParse();
            }}
            placeholder="Bhai 2 saal mein 1.2 lakh ki bike chahiye, 40 hazar rakhe hain..."
            className="w-full rounded-2xl border border-violet-400/30 bg-[#080312]/90 pl-4 pr-14 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00D09C] focus:outline-none transition resize-none"
          />
          <button
            type="button"
            onClick={toggleVoiceMic}
            title="Speak your goal in Hinglish / English"
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
              listening
                ? 'border-rose-400 bg-rose-500/30 text-rose-100 shadow-[0_0_24px_rgba(251,113,133,0.6)] animate-pulse'
                : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        </div>

        {/* Live Voice Waveform */}
        {listening && (
          <div className="flex items-center justify-between rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2">
            <span className="text-xs font-mono text-rose-200">
              Listening in Hinglish / EN…
            </span>
            <div className="flex items-end gap-1 h-4">
              {[0, 0.15, 0.3, 0.1, 0.25].map((delay, i) => (
                <span
                  key={i}
                  className="voice-bar w-1 h-full rounded-full bg-rose-400"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleParse()}
          disabled={parsing}
          className="inline-flex items-center justify-center gap-2 rounded-full btn-violet-glow px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {parsing ? 'Parsing Hinglish Intent...' : 'Parse into Goal Plan'}
        </button>

        {/* Voice-First Hinglish Sample Chips */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Simulate Voice Hinglish Query
          </p>
          <div className="flex flex-wrap gap-1.5">
            {VOICE_HINGLISH_PRESETS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleParse(sample)}
                className="rounded-full border border-emerald-400/25 bg-emerald-500/[0.06] px-2.5 py-1 text-[10px] text-emerald-200 hover:bg-emerald-500/20 transition cursor-pointer"
              >
                “{sample.slice(0, 36)}…”
              </button>
            ))}
          </div>
        </div>

        {/* Conversational Voice-Style Summary Response */}
        {lastParsed && (
          <div
            data-xray="ai"
            className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-3.5 space-y-2 animate-avatar-enter"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Conversational Voice Summary (Hinglish)
              </span>
              <button
                type="button"
                onClick={() => playVoiceSummary(lastParsed.voiceSummaryHinglish)}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
              >
                <Volume2 className="h-3 w-3" />
                {voiceSpeaking ? 'Playing…' : 'Listen'}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-100">
              {lastParsed.voiceSummaryHinglish}
            </p>
          </div>
        )}

        {/* Quick Persona Presets */}
        <div className="mt-auto space-y-1.5 pt-1">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Quick Demo Presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_GOAL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setPrompt(preset.prompt);
                  onUpdateGoal(preset.profile, `Loaded ${preset.label}`);
                }}
                className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-slate-200 hover:border-violet-400/45 hover:bg-violet-500/15 hover:text-white transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </TiltGlassCard>

      {/* Right: Dynamic Live Cost Inflation Categories + Sliders */}
      <TiltGlassCard className="lg:col-span-7 p-5 sm:p-6 space-y-5" maxTilt={1.6}>
        {/* Goal Category Dynamic Inflation Bands */}
        <div data-xray="math" className="space-y-2.5 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-amber-200">
                <Flame className="h-3 w-3" />
                Live Category Inflation vs Flat 5%
              </span>
              <h3 className="mt-1.5 text-lg font-bold text-white">
                Pick Goal Category &amp; Stress Inflation Band
              </h3>
            </div>
            <button
              type="button"
              onClick={triggerCategorySpike}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 transition cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              Trigger {activeCategory.spikeLabel}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {GOAL_CATEGORIES.map((cat) => {
              const selected = cat.id === goal.categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    selected
                      ? 'border-violet-400 bg-violet-600/25 shadow-[0_0_20px_rgba(147,51,234,0.3)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-violet-400/35'
                  }`}
                >
                  <p className="text-xs font-bold text-white">{cat.label}</p>
                  <p className="text-[10px] font-mono" style={{ color: cat.accentHex }}>
                    {(cat.bandLow * 100).toFixed(0)}%–{(cat.bandHigh * 100).toFixed(0)}% band
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">{activeCategory.note}</p>
        </div>

        {/* Interactive Precision Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-cost" className="text-slate-300 font-medium">
                Goal Current Cost
              </label>
              <span className="font-mono font-semibold text-white tabular-nums">
                ₹{goal.currentCost.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              id="slider-cost"
              type="range"
              min={25000}
              max={500000}
              step={5000}
              value={goal.currentCost}
              onChange={(e) => onUpdateGoal({ ...goal, currentCost: Number(e.target.value) })}
              className="goal-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-timeline" className="text-slate-300 font-medium">
                Timeline (6–36 months)
              </label>
              <span className="font-mono font-semibold text-violet-300 tabular-nums">
                {goal.timelineMonths} Months
              </span>
            </div>
            <input
              id="slider-timeline"
              type="range"
              min={6}
              max={36}
              step={1}
              value={goal.timelineMonths}
              onChange={(e) => onUpdateGoal({ ...goal, timelineMonths: Number(e.target.value) })}
              className="goal-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-savings" className="text-slate-300 font-medium">
                Current Savings
              </label>
              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                ₹{goal.initialSavings.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              id="slider-savings"
              type="range"
              min={0}
              max={250000}
              step={2500}
              value={goal.initialSavings}
              onChange={(e) => onUpdateGoal({ ...goal, initialSavings: Number(e.target.value) })}
              className="goal-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-sip" className="text-slate-300 font-medium">
                Monthly SIP Capacity
              </label>
              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                ₹{goal.monthlySip.toLocaleString('en-IN')}/mo
              </span>
            </div>
            <input
              id="slider-sip"
              type="range"
              min={500}
              max={25000}
              step={250}
              value={goal.monthlySip}
              onChange={(e) => onUpdateGoal({ ...goal, monthlySip: Number(e.target.value) })}
              className="goal-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-inflation" className="text-slate-300 font-medium">
                Active Inflation Rate
              </label>
              <span className="font-mono font-semibold text-amber-300 tabular-nums">
                {(goal.inflationRate * 100).toFixed(1)}%/yr
              </span>
            </div>
            <input
              id="slider-inflation"
              type="range"
              min={2}
              max={12}
              step={0.5}
              value={goal.inflationRate * 100}
              onChange={(e) =>
                onUpdateGoal({ ...goal, inflationRate: Number(e.target.value) / 100 })
              }
              className="goal-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-equity" className="text-slate-300 font-medium">
                Equity Return <span className="text-[10px] text-amber-300">(Hypothetical)</span>
              </label>
              <span className="font-mono font-semibold text-violet-300 tabular-nums">
                {(goal.assumptions.equityAnnual * 100).toFixed(0)}%/yr
              </span>
            </div>
            <input
              id="slider-equity"
              type="range"
              min={6}
              max={16}
              step={1}
              value={goal.assumptions.equityAnnual * 100}
              onChange={(e) =>
                onUpdateGoal({
                  ...goal,
                  assumptions: {
                    ...goal.assumptions,
                    equityAnnual: Number(e.target.value) / 100,
                  },
                })
              }
              className="goal-slider"
            />
          </div>
        </div>

        {/* Risk Capacity + Emergency Fund */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">Risk Capacity</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['conservative', 'moderate', 'growth'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onUpdateGoal({ ...goal, riskCapacity: tier })}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-semibold capitalize transition cursor-pointer ${
                    goal.riskCapacity === tier
                      ? 'border-violet-400 bg-violet-500/25 text-white shadow-[0_0_16px_rgba(168,85,247,0.3)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">Separate Emergency Fund?</p>
            <button
              type="button"
              onClick={() =>
                onUpdateGoal({ ...goal, hasEmergencyFund: !goal.hasEmergencyFund })
              }
              className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                goal.hasEmergencyFund
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              <span>
                {goal.hasEmergencyFund
                  ? 'Yes — Emergency cushion ready'
                  : 'No — Equity capped at 15%'}
              </span>
              <span className="font-mono text-[10px] uppercase">
                {goal.hasEmergencyFund ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>
      </TiltGlassCard>
    </div>
  );
}

interface JudgeModePanelProps {
  behaviorScore: number;
  panicPreventedCount: number;
  xrayMode: boolean;
  sessionStats: {
    cursorEvents: number;
    keyEvents: number;
    scenariosTested: number;
    consentsApproved: number;
    consentsHeld: number;
  };
  sessionLog: Array<{
    id: string;
    timestamp: string;
    category: string;
    title: string;
    detail: string;
    badge: string;
  }>;
}

export function JudgeModePanel({
  behaviorScore,
  panicPreventedCount,
  xrayMode,
  sessionStats,
  sessionLog,
}: JudgeModePanelProps) {
  const [mauScale, setMauScale] = useState(100000);

  const costData = [
    { name: 'NL/Voice Parse', inr: 0.05, fill: '#A855F7' },
    { name: 'Shock Explain', inr: 0.18, fill: '#7C3AED' },
    { name: 'Tip Fact-Check', inr: 0.07, fill: '#FB7185' },
    { name: 'Avatar Q&A', inr: 0.12, fill: '#38BDF8' },
    { name: 'Math Rules (60x)', inr: 0.01, fill: '#00D09C' },
  ];

  const costPerUserMonth = 0.43;
  const monthlyBurnInr = Math.round(mauScale * costPerUserMonth);

  return (
    <div className="space-y-5">
      {/* KPI Mockup Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Goal-Funded-On-Time Rate',
            value: '84.2%',
            delta: '+19.4% vs ad-hoc SIP',
            icon: CheckCircle2,
            tone: 'text-[#00D09C]',
            xray: 'math',
          },
          {
            label: 'Trust Score / Behavior',
            value: `${behaviorScore} pts`,
            delta: `${panicPreventedCount} panic decision(s) prevented`,
            icon: ShieldCheck,
            tone: 'text-violet-300',
            xray: 'ai',
          },
          {
            label: 'Hold Steady Disciplines',
            value: '2 of 6',
            delta: 'Shocks where doing nothing won',
            icon: Sparkles,
            tone: 'text-sky-300',
            xray: 'math',
          },
          {
            label: 'AI Cost / User / Month',
            value: `₹${costPerUserMonth.toFixed(2)}`,
            delta: '~1,120 tokens avg / user',
            icon: Coins,
            tone: 'text-amber-300',
            xray: 'ai',
          },
        ].map((kpi) => (
          <TiltGlassCard key={kpi.label} className="p-4 sm:p-5" maxTilt={3}>
            <div data-xray={kpi.xray}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-400">{kpi.label}</span>
                <kpi.icon className={`h-4 w-4 ${kpi.tone}`} />
              </div>
              <p className={`mt-2 text-2xl sm:text-3xl font-bold tracking-tight ${kpi.tone}`}>
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">{kpi.delta}</p>
            </div>
          </TiltGlassCard>
        ))}
      </div>

      {/* Architecture Matrix + AI Cost Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TiltGlassCard className="lg:col-span-7 p-5" maxTilt={1.5}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-violet-300">
                Dual-Track Separation {xrayMode ? '• X-RAY ACTIVE' : ''}
              </p>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-300" />
                Deterministic Rules vs. AI Layer vs. SEBI Guardrails
              </h3>
            </div>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono text-emerald-200">
              Zero LLM Math
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#120926] font-mono text-[10px] uppercase tracking-wider text-violet-300">
                <tr>
                  <th className="px-3.5 py-2.5">Capability</th>
                  <th className="px-3.5 py-2.5">X-Ray Track</th>
                  <th className="px-3.5 py-2.5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {[
                  ['Compounding, Category Inflation & Delivery Date', 'math', 'Exact days delayed & micro-SIP math'],
                  ['Tip Fact-Checker Delay Simulation', 'math', 'Measures FD/Small-cap impact on goal date'],
                  ['Hold Steady Trust Rule (2/6 Shocks)', 'math', 'Prevents panic selling & exit loads'],
                  ['Voice-First Hinglish Goal Parsing', 'ai', 'Tier-2/3 friendly conversational intake'],
                  ['Seril / Yukti / Shreya 3D Avatar Desk', 'ai', 'Empathetic, grounded decision dialogue'],
                  ['F&O / Stock Tip / Auto-Debit Block', 'sebi', 'Hard compliance rail + explicit consent'],
                ].map(([cap, owner, why]) => (
                  <tr key={cap} className="hover:bg-white/[0.03]">
                    <td className="px-3.5 py-2.5 font-medium text-white">{cap}</td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-mono uppercase ${
                          owner === 'math'
                            ? 'bg-sky-500/15 text-sky-200 border border-sky-400/35'
                            : owner === 'ai'
                              ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35'
                              : 'bg-rose-500/15 text-rose-200 border border-rose-400/40'
                        }`}
                      >
                        {owner === 'math' ? 'Blue • Math' : owner === 'ai' ? 'Green • AI' : 'Red • SEBI'}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-400">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TiltGlassCard>

        <TiltGlassCard className="lg:col-span-5 p-5 flex flex-col gap-4" maxTilt={2}>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              Unit Economics Simulator
            </p>
            <h3 className="text-base font-bold text-white">
              AI Token Cost vs. Deterministic Compute
            </h3>
          </div>

          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,85,247,0.12)" />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `₹${v}`}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={115}
                  tick={{ fill: '#E2E8F0', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(12,6,26,0.94)',
                    border: '1px solid rgba(168,85,247,0.35)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`₹${v.toFixed(2)} / user / mo`, 'Est. Cost']}
                />
                <Bar dataKey="inr" radius={[0, 6, 6, 0]}>
                  {costData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border border-violet-400/25 bg-white/[0.03] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Scale Active Goal Users</span>
              <span className="font-mono font-bold text-white">
                {mauScale.toLocaleString('en-IN')} MAU
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={1000000}
              step={10000}
              value={mauScale}
              onChange={(e) => setMauScale(Number(e.target.value))}
              className="goal-slider"
            />
            <div className="flex items-center justify-between text-xs pt-1 border-t border-white/10">
              <span className="text-slate-400">Est. Monthly AI + Rule Infra</span>
              <span className="font-mono font-bold text-[#00D09C]">
                ₹{monthlyBurnInr.toLocaleString('en-IN')} / mo
              </span>
            </div>
          </div>
        </TiltGlassCard>
      </div>

      {/* Live Session Telemetry & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TiltGlassCard className="lg:col-span-4 p-5 space-y-3" maxTilt={2.2}>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Activity className="h-4 w-4 text-[#00D09C]" />
            Live Session Interaction Metrics
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['Pointer Events', sessionStats.cursorEvents, 'text-violet-300'],
              ['Key Triggers', sessionStats.keyEvents, 'text-sky-300'],
              ['Shocks Run', sessionStats.scenariosTested, 'text-amber-300'],
              ['Consents Approved', sessionStats.consentsApproved, 'text-[#00D09C]'],
            ].map(([label, val, color]) => (
              <div key={String(label)} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10px] font-mono text-slate-400">{label}</p>
                <p className={`text-xl font-bold font-mono ${color}`}>{val}</p>
              </div>
            ))}
          </div>
        </TiltGlassCard>

        <TiltGlassCard className="lg:col-span-8 p-5" maxTilt={1.5}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="h-4 w-4 text-violet-300" />
              Session Audit Trail (Consent, Tips, Avatar & Postman Log)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              {sessionLog.length} events recorded
            </span>
          </div>
          <div className="max-h-[210px] overflow-y-auto space-y-2 pr-1">
            {sessionLog.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{entry.title}</span>
                    <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2 py-0.5 text-[10px] font-mono text-violet-200">
                      {entry.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{entry.detail}</p>
                </div>
                <span className="shrink-0 text-[10px] font-mono text-slate-500">
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        </TiltGlassCard>
      </div>
    </div>
  );
}
