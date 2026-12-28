'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  Cpu,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { FORMAT_INR } from '@/lib/personas';
import type {
  ExplanationPayload,
  GoalProfile,
  LanguageMode,
  ScenarioResult,
} from '@/lib/types';

interface ConsentModalProps {
  open: boolean;
  goal: GoalProfile;
  scenario: ScenarioResult | null;
  explanation: ExplanationPayload | null;
  lang: LanguageMode;
  onToggleLang: () => void;
  onApprove: () => void;
  onHold: () => void;
  onClose: () => void;
}

export function ConsentModal({
  open,
  goal,
  scenario,
  explanation,
  lang,
  onToggleLang,
  onApprove,
  onHold,
  onClose,
}: ConsentModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);
  const [asking, setAsking] = useState(false);

  // Sync native <dialog> modal state cleanly
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setAskOpen(false);
      setChatHistory([]);
      setQuestion('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive enhancement fallback for closedby="any" light dismiss in older Safari
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      // Reset returnValue so previous decisions never leak
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const down = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const up = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', down);
      dialog.addEventListener('pointerup', up);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', down);
        dialog.removeEventListener('pointerup', up);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose]);

  const askAi = async (customQ?: string) => {
    const q = (customQ ?? question).trim();
    if (!q || !scenario) return;
    setAsking(true);
    setChatHistory((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');

    try {
      const res = await fetch('/api/ask-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          goal,
          scenarioId: scenario.definition.id,
          lang,
        }),
      });
      const data = await res.json();
      setChatHistory((prev) => [
        ...prev,
        { role: 'ai', text: data.answer ?? 'Unable to generate explanation right now.' },
      ]);
    } catch {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'ai',
          text: 'Network error while reaching AI layer — deterministic rule summary remains visible above.',
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const actionColor =
    scenario?.action === 'Rebalance'
      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
      : scenario?.action === 'Top-Up Required'
        ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
        : 'border-violet-400/40 bg-violet-500/15 text-violet-200';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="consent-modal-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto outline-none"
    >
      {scenario && explanation && (
        <div className="relative overflow-y-auto max-h-[90vh] rounded-3xl border border-violet-400/35 bg-gradient-to-b from-[#130a2b]/95 via-[#0b0618]/98 to-[#070312] p-5 sm:p-7 shadow-[0_32px_120px_rgba(124,58,237,0.45)] backdrop-blur-2xl">
          {/* Top header bar */}
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${actionColor}`}>
                  <Sparkles className="h-3 w-3" />
                  {scenario.action}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-mono text-sky-200">
                  <Calculator className="h-3 w-3" />
                  Rules Engine
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-mono text-violet-200">
                  <Bot className="h-3 w-3" />
                  AI Explanation
                </span>
              </div>
              <h1 id="consent-modal-title" className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {explanation.headline[lang]}
              </h1>
              <p className="text-xs font-mono text-violet-300/80">
                Shock: {scenario.definition.title} • {scenario.definition.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleLang}
                className="rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-500/25 transition cursor-pointer"
              >
                {lang === 'en' ? 'Hinglish' : 'English'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Before vs After Quant Strip (Deterministic Engine) */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span>Before Shock</span>
                <Calculator className="h-3 w-3 text-sky-400" />
              </div>
              <p className="mt-1 text-lg font-bold text-white tabular-nums">
                {FORMAT_INR(scenario.before.projectedCorpus)}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums">
                Target {FORMAT_INR(scenario.before.targetCost)}
              </p>
            </div>

            <div className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-3.5">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-violet-200">
                <span>After Plan Action</span>
                <ArrowRight className="h-3 w-3 text-[#00D09C]" />
              </div>
              <p className="mt-1 text-lg font-bold text-[#00D09C] tabular-nums">
                {FORMAT_INR(scenario.after.projectedCorpus)}
              </p>
              <p className="text-[11px] text-violet-200/80 tabular-nums">
                {scenario.after.diffFromTarget >= 0 ? 'Surplus ' : 'Shortfall '}
                {FORMAT_INR(Math.abs(scenario.after.diffFromTarget))} vs {FORMAT_INR(scenario.after.targetCost)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span>Delivery Date</span>
                <Cpu className="h-3 w-3 text-violet-300" />
              </div>
              <p className="mt-1 text-sm font-semibold text-white">
                {scenario.before.timeToGoal.scheduledDateLabel} →{' '}
                <span className={scenario.after.timeToGoal.daysDelta > 15 ? 'text-amber-300' : 'text-[#00D09C]'}>
                  {scenario.after.timeToGoal.projectedDateLabel}
                </span>
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                {scenario.after.timeToGoal.daysDelta > 0
                  ? `+${scenario.after.timeToGoal.daysDelta} days delay`
                  : scenario.after.timeToGoal.daysDelta < -5
                    ? `${Math.abs(scenario.after.timeToGoal.daysDelta)} days early`
                    : 'Right on schedule'}
              </p>
            </div>
          </div>

          {/* Plain-language AI Explanation Cards */}
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-violet-400/20 bg-[#120926]/80 p-4">
              <div className="mb-1.5 flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-violet-300">
                <Bot className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'What Happened (AI Plain Language)' : 'Kya Hua (Simple Hinglish)'}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-100">{explanation.whatHappened[lang]}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4">
                <div className="mb-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                  {lang === 'en' ? 'Why Engine Suggests This' : 'Engine Ye Kyun Bol Raha Hai'}
                </div>
                <p className="text-[13px] leading-relaxed text-slate-200">{explanation.whySuggested[lang]}</p>
              </div>

              <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
                <div className="mb-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-300">
                  {lang === 'en' ? 'Honest Trade-Off' : 'Clear Trade-Off'}
                </div>
                <p className="text-[13px] leading-relaxed text-slate-200">{explanation.tradeOff[lang]}</p>
              </div>
            </div>
          </div>

          {/* Deterministic Rules Trace Pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {scenario.rulesTriggered.map((rule) => (
              <span
                key={rule}
                className="rounded-lg border border-sky-400/20 bg-sky-500/5 px-2.5 py-1 text-[10px] font-mono text-sky-200/90"
              >
                {rule}
              </span>
            ))}
          </div>

          {/* Ask AI Why Interactive Panel */}
          {askOpen && (
            <div className="mt-4 rounded-2xl border border-violet-400/30 bg-[#0b0517] p-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Why do I need Equity at all?',
                  'Are taxes and exit loads included?',
                  'How much extra SIP or time works?',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => askAi(chip)}
                    className="rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-200 hover:bg-violet-500/20 transition cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              {chatHistory.length > 0 && (
                <div className="max-h-36 overflow-y-auto space-y-2 pr-1">
                  {chatHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-8 bg-violet-600/25 border border-violet-400/25 text-white'
                          : 'mr-4 bg-white/[0.05] border border-emerald-400/20 text-slate-200'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askAi();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Ask why (e.g., What if I delay the bike 3 months?)'
                      : 'Sawal poochhein (e.g., 3 mahine wait karein toh?)'
                  }
                  className="flex-1 rounded-xl border border-violet-400/30 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={asking}
                  className="inline-flex items-center gap-1 rounded-xl btn-violet-glow px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {asking ? '...' : 'Ask'}
                </button>
              </form>
            </div>
          )}

          {/* Explicit User Consent Action Bar */}
          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onApprove}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full btn-emerald-glow px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {explanation.actionButtonLabel[lang]}
            </button>

            <button
              type="button"
              autoFocus
              onClick={onHold}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] transition cursor-pointer"
            >
              {lang === 'en' ? 'Keep Current Plan (Hold)' : 'Current Plan Rakhein'}
            </button>

            <button
              type="button"
              onClick={() => setAskOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-4 py-2.5 text-sm font-medium text-violet-100 hover:bg-violet-500/25 transition cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              Ask AI Why
            </button>
          </div>

          {/* Consent guarantee + SEBI Guardrail Footer */}
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <span>
              <strong className="text-slate-200">Zero Auto-Execution & SEBI Guardrail:</strong> No money or allocation moves without your explicit approval. Educational asset-class guidance only — not guaranteed returns or SEBI-regulated stock/mutual-fund advice. Compounding ignores taxes, fees & exit loads.
            </span>
          </div>
        </div>
      )}
    </dialog>
  );
}
