'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Eye,
  Flame,
  Keyboard,
  Languages,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { generateScenarioExplanation } from '@/lib/ai-explainer';
import { buildEnginePlan, simulateScenario } from '@/lib/engine';
import {
  AARAV_PERSONA,
  AVATAR_CONSULTANTS,
  FORMAT_COMPACT_INR,
  FORMAT_INR,
  SCENARIO_DEFINITIONS,
} from '@/lib/personas';
import type {
  AvatarId,
  EnginePlan,
  ExplanationPayload,
  GoalProfile,
  LanguageMode,
  ParsedGoalResult,
  PostmanNewsItem,
  ScenarioId,
  ScenarioResult,
  SessionLogEntry,
  TipFactCheckResult,
} from '@/lib/types';
import { AvatarConsultantDock } from './AvatarConsultantDock';
import { ConsentModal } from './ConsentModal';
import { GlidePathCharts } from './GlidePathCharts';
import { GoalOnboardingStudio, JudgeModePanel } from './JudgeModePanel';
import { Orbital3DCore } from './Orbital3DCore';
import { PostmanDispatchPopup } from './PostmanDispatchPopup';
import { TiltGlassCard } from './TiltGlassCard';
import { TipFactChecker } from './TipFactChecker';

type ActiveTab = 'overview' | 'onboarding' | 'scenarios' | 'glidepath' | 'judge';

const STORAGE_KEY = 'groww_goalai_session_v2';

const SCENARIO_ICONS: Record<ScenarioId, React.ComponentType<{ className?: string }>> = {
  market_dip: TrendingDown,
  market_rally: TrendingUp,
  inflation_shock: Flame,
  rate_cut: BarChart3,
  income_raise: Wallet,
  job_loss: Briefcase,
};

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function GrowwGoalAIDashboard() {
  const [goal, setGoal] = useState<GoalProfile>(AARAV_PERSONA);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [lang, setLang] = useState<LanguageMode>('en');
  const [xrayMode, setXrayMode] = useState(false);
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [shortcutHudOpen, setShortcutHudOpen] = useState(false);
  const [scrubMonth, setScrubMonth] = useState(12);
  const [appliedBadges, setAppliedBadges] = useState<Record<string, string>>({});

  // Trust Engine / Behavior Score
  const [behaviorScore, setBehaviorScore] = useState(72);
  const [panicPreventedCount, setPanicPreventedCount] = useState(2);

  // 3D Avatar Consultant Dock (Seril, Yukti, Shreya)
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [activeAvatar, setActiveAvatar] = useState<AvatarId>('yukti');
  const [avatarSeedPrompt, setAvatarSeedPrompt] = useState<string | null>(null);

  // Postman Dispatch Popup
  const [postmanOpen, setPostmanOpen] = useState(false);
  const [readDispatchIds, setReadDispatchIds] = useState<string[]>([]);

  // Interactive cursor + keyboard + session state
  const [pointerNorm, setPointerNorm] = useState({ x: 0, y: 0 });
  const [cursorPx, setCursorPx] = useState({ x: 400, y: 240 });
  const [pulseTick, setPulseTick] = useState(0);
  const [keyToast, setKeyToast] = useState<{ key: string; label: string } | null>(null);
  const [sessionStats, setSessionStats] = useState({
    cursorEvents: 0,
    keyEvents: 0,
    scenariosTested: 0,
    consentsApproved: 0,
    consentsHeld: 0,
  });
  const [sessionLog, setSessionLog] = useState<SessionLogEntry[]>([
    {
      id: 'seed-1',
      timestamp: '00:00:01',
      category: 'system',
      title: 'Loaded Default Persona: Aarav (Indore)',
      detail: 'Bike ₹1,20,000 → ₹1,32,300 at 5% inflation (24m, ₹40k saved, ₹3k SIP)',
      badge: 'SEED',
    },
  ]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMoveSampleRef = useRef(0);

  const plan: EnginePlan = useMemo(() => buildEnginePlan(goal), [goal]);
  const [apiScenario, setApiScenario] = useState<ScenarioResult | null>(null);
  const [apiExplanation, setApiExplanation] = useState<ExplanationPayload | null>(null);

  const activeScenario: ScenarioResult | null = useMemo(() => {
    if (!activeScenarioId) return null;
    if (apiScenario && apiScenario.definition.id === activeScenarioId) return apiScenario;
    return simulateScenario(goal, activeScenarioId);
  }, [activeScenarioId, apiScenario, goal]);

  const activeExplanation: ExplanationPayload | null = useMemo(() => {
    if (!activeScenario) return null;
    if (apiExplanation && apiScenario?.definition.id === activeScenario.definition.id) {
      return apiExplanation;
    }
    return generateScenarioExplanation(activeScenario, goal.goalName);
  }, [activeScenario, apiExplanation, apiScenario, goal.goalName]);

  // Hydrate persisted session
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.goal) setGoal({ ...AARAV_PERSONA, ...parsed.goal });
        if (parsed.lang) setLang(parsed.lang);
        if (typeof parsed.behaviorScore === 'number') setBehaviorScore(parsed.behaviorScore);
        if (typeof parsed.panicPreventedCount === 'number') {
          setPanicPreventedCount(parsed.panicPreventedCount);
        }
        if (Array.isArray(parsed.readDispatchIds)) setReadDispatchIds(parsed.readDispatchIds);
        if (parsed.sessionStats) setSessionStats(parsed.sessionStats);
        if (Array.isArray(parsed.sessionLog) && parsed.sessionLog.length > 0) {
          setSessionLog(parsed.sessionLog.slice(0, 30));
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          goal,
          lang,
          behaviorScore,
          panicPreventedCount,
          readDispatchIds,
          sessionStats,
          sessionLog: sessionLog.slice(0, 30),
        })
      );
    } catch {
      // ignore quota
    }
  }, [goal, lang, behaviorScore, panicPreventedCount, readDispatchIds, sessionStats, sessionLog]);

  const pushLog = useCallback((entry: Omit<SessionLogEntry, 'id' | 'timestamp'>) => {
    setSessionLog((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTime(),
        ...entry,
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const showKeyToast = useCallback((key: string, label: string) => {
    setKeyToast({ key, label });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setKeyToast(null), 1900);
  }, []);

  const summonAvatar = useCallback(
    (avatarId: AvatarId, seedPrompt?: string) => {
      setActiveAvatar(avatarId);
      if (seedPrompt) setAvatarSeedPrompt(seedPrompt);
      setAvatarOpen(true);
      setPulseTick((t) => t + 1);
      const name = AVATAR_CONSULTANTS.find((a) => a.id === avatarId)?.name ?? avatarId;
      showKeyToast('3D', `${name} entered chat`);
    },
    [showKeyToast]
  );

  const triggerScenario = useCallback(
    async (id: ScenarioId, source: 'click' | 'keyboard' = 'click') => {
      const def = SCENARIO_DEFINITIONS.find((s) => s.id === id);
      if (!def) return;

      setActiveScenarioId(id);
      setActiveAvatar(def.suggestedAvatar);
      setScrubMonth(Math.min(def.month, goal.timelineMonths));
      setPulseTick((t) => t + 1);
      setModalOpen(true);

      setSessionStats((prev) => ({
        ...prev,
        scenariosTested: prev.scenariosTested + 1,
      }));

      pushLog({
        category: source === 'keyboard' ? 'keyboard' : 'scenario',
        title: `Triggered ${def.title}`,
        detail: def.shockSummary,
        badge: source === 'keyboard' ? `KEY ${def.hotkey}` : 'SHOCK',
      });

      try {
        const res = await fetch('/api/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal, scenarioId: id }),
        });
        if (res.ok) {
          const data = await res.json();
          setApiScenario(data.scenario);
          setApiExplanation(data.explanation);
        }
      } catch {
        setApiScenario(null);
        setApiExplanation(null);
      }
    },
    [goal, pushLog]
  );

  const loadAaravCase = useCallback(
    (source: 'click' | 'keyboard' = 'click') => {
      setGoal(AARAV_PERSONA);
      setActiveScenarioId(null);
      setApiScenario(null);
      setApiExplanation(null);
      setScrubMonth(12);
      setAppliedBadges({});
      setPulseTick((t) => t + 1);
      pushLog({
        category: source === 'keyboard' ? 'keyboard' : 'system',
        title: 'Reset to Aarav (Indore)',
        detail: 'Restored ₹1,20,000 bike goal, 24m timeline, ₹40k saved, ₹3k SIP',
        badge: source === 'keyboard' ? 'KEY A' : 'PRESET',
      });
    },
    [pushLog]
  );

  const handleUpdateGoal = useCallback(
    (next: GoalProfile, logTitle?: string) => {
      setGoal(next);
      setApiScenario(null);
      setApiExplanation(null);
      setScrubMonth((m) => Math.min(m, next.timelineMonths));
      if (logTitle) {
        pushLog({
          category: 'goal',
          title: logTitle,
          detail: `${next.goalName} • ${FORMAT_INR(next.currentCost)} • ${next.timelineMonths}m • SIP ${FORMAT_INR(next.monthlySip)}`,
          badge: 'GOAL',
        });
      }
    },
    [pushLog]
  );

  const handleApproveConsent = useCallback(() => {
    if (!activeScenario) return;
    const sid = activeScenario.definition.id;
    const isHoldAction = activeScenario.action === 'Hold Steady / Do Nothing';

    setSessionStats((prev) => ({
      ...prev,
      consentsApproved: prev.consentsApproved + 1,
    }));
    setAppliedBadges((prev) => ({
      ...prev,
      [sid]: isHoldAction ? 'Held Steady ✓' : `Approved: ${activeScenario.action}`,
    }));

    if (isHoldAction) {
      setBehaviorScore((s) => Math.min(100, s + 15));
      setPanicPreventedCount((c) => c + 1);
    } else {
      setBehaviorScore((s) => Math.min(100, s + 6));
    }

    if (activeScenario.action === 'Top-Up Required' || sid === 'income_raise') {
      setGoal((prev) => ({
        ...prev,
        monthlySip: activeScenario.after.recommendedSip,
      }));
      // Clear cached API snapshot so charts immediately recompute with new SIP
      setApiScenario(null);
      setApiExplanation(null);
    }

    pushLog({
      category: 'consent',
      title: isHoldAction
        ? `Celebrated Hold Steady (+15 Score)`
        : `Approved: ${activeScenario.action}`,
      detail: `${activeScenario.definition.title} → ${activeScenario.after.timeToGoal.headline}`,
      badge: isHoldAction ? 'TRUST ✓' : 'CONSENT ✓',
    });
    setModalOpen(false);
    setPulseTick((t) => t + 1);
    showKeyToast('✓', isHoldAction ? 'Hold Steady (+15 Score)' : `Applied ${activeScenario.action}`);
  }, [activeScenario, pushLog, showKeyToast]);

  const handleHoldConsent = useCallback(() => {
    if (!activeScenario) return;
    const sid = activeScenario.definition.id;
    setSessionStats((prev) => ({
      ...prev,
      consentsHeld: prev.consentsHeld + 1,
    }));
    setAppliedBadges((prev) => ({
      ...prev,
      [sid]: 'Held Current Plan',
    }));
    setBehaviorScore((s) => Math.min(100, s + 5));
    pushLog({
      category: 'consent',
      title: `Kept Current Plan (Hold)`,
      detail: `${activeScenario.definition.title} — user exercised explicit consent`,
      badge: 'HOLD',
    });
    setModalOpen(false);
    showKeyToast('HOLD', 'Kept current allocation');
  }, [activeScenario, pushLog, showKeyToast]);

  const handleMarkDispatchRead = useCallback(
    (item: PostmanNewsItem) => {
      if (!readDispatchIds.includes(item.id)) {
        setReadDispatchIds((prev) => [...prev, item.id]);
        setBehaviorScore((s) => Math.min(100, s + 3));
        pushLog({
          category: 'postman',
          title: `Read Dispatch: ${item.tag}`,
          detail: item.title,
          badge: 'POSTMAN',
        });
      }
    },
    [pushLog, readDispatchIds]
  );

  // Global cursor listener
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      setPointerNorm({ x: (e.clientX / w - 0.5) * 2, y: (e.clientY / h - 0.5) * 2 });
      setCursorPx({ x: e.clientX, y: e.clientY });

      const now = Date.now();
      if (now - lastMoveSampleRef.current > 240) {
        lastMoveSampleRef.current = now;
        setSessionStats((prev) => ({ ...prev, cursorEvents: prev.cursorEvents + 1 }));
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();

      if (['1', '2', '3', '4', '5', '6'].includes(k)) {
        const idx = parseInt(k, 10) - 1;
        const target = SCENARIO_DEFINITIONS[idx];
        if (target) {
          setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
          showKeyToast(k, target.shortTitle);
          triggerScenario(target.id, 'keyboard');
        }
        return;
      }

      if (k === 'x') {
        setXrayMode((v) => {
          showKeyToast('X', !v ? 'Judge X-Ray ON' : 'Judge X-Ray OFF');
          return !v;
        });
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        return;
      }

      if (k === 'c') {
        setAvatarOpen((v) => !v);
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('C', '3D Avatar Consultants');
        return;
      }

      if (k === 'n') {
        setPostmanOpen((v) => !v);
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('N', 'Postman Dispatch News');
        return;
      }

      if (k === 'l') {
        setLang((prev) => {
          const next = prev === 'en' ? 'hinglish' : 'en';
          showKeyToast('L', next === 'en' ? 'English Mode' : 'Hinglish Mode');
          return next;
        });
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        return;
      }

      if (k === 'm') {
        setActiveTab((prev) => (prev === 'judge' ? 'overview' : 'judge'));
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('M', 'Judge Architecture Mode');
        return;
      }

      if (k === 'g') {
        e.preventDefault();
        setActiveTab('onboarding');
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('G', 'Voice Hinglish Studio');
        setTimeout(() => document.getElementById('nl-goal-input')?.focus(), 80);
        return;
      }

      if (k === 'a' || k === 'r') {
        loadAaravCase('keyboard');
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast(k.toUpperCase(), 'Loaded Aarav (Indore)');
        return;
      }

      if (k === ' ') {
        e.preventDefault();
        setPulseTick((t) => t + 1);
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('SPACE', '3D Core Pulse');
        return;
      }

      if (e.key === 'ArrowRight') {
        setScrubMonth((m) => Math.min(goal.timelineMonths, m + 1));
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('→', 'Next Month');
        return;
      }

      if (e.key === 'ArrowLeft') {
        setScrubMonth((m) => Math.max(0, m - 1));
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('←', 'Prev Month');
        return;
      }

      if (e.key === '?') {
        setShortcutHudOpen((v) => !v);
        setSessionStats((prev) => ({ ...prev, keyEvents: prev.keyEvents + 1 }));
        showKeyToast('?', 'Keyboard HUD');
        return;
      }

      if (e.key === 'Escape') {
        setShortcutHudOpen(false);
        setPostmanOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goal.timelineMonths, loadAaravCase, showKeyToast, triggerScenario]);

  const navTabs: Array<{ id: ActiveTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'onboarding', label: 'Goal Studio' },
    { id: 'scenarios', label: 'Shocks & Tips' },
    { id: 'glidepath', label: 'Glide Path' },
    { id: 'judge', label: 'Judge Mode' },
  ];

  const savFillPct = Math.min(100, (plan.baseline.savingsOnlyCorpus / plan.targetCost) * 100);
  const debtFillPct = Math.min(100, (plan.baseline.debtOnlyCorpus / plan.targetCost) * 100);
  const glideFillPct = Math.min(100, (plan.projectedCorpus / plan.targetCost) * 100);

  return (
    <div
      className={`relative min-h-screen ambient-universe text-white overflow-x-clip ${
        xrayMode ? 'xray-active' : ''
      }`}
    >
      <div className="pointer-events-none fixed inset-0 cyber-grid opacity-70" />

      {/* Cursor-following ethereal ambient orb */}
      <div
        className="pointer-events-none fixed z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl transition-transform duration-150 ease-out"
        style={{
          left: cursorPx.x,
          top: cursorPx.y,
          background:
            'radial-gradient(circle, rgba(168,85,247,0.28) 0%, rgba(0,208,156,0.08) 45%, transparent 72%)',
        }}
      />

      {/* Top Glass Pill Navbar */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2">
        <div className="mx-auto max-w-[1360px] flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 group cursor-pointer shrink-0"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/40 bg-gradient-to-br from-[#00D09C] via-[#6D28D9] to-[#130a2b] shadow-[0_0_24px_rgba(0,208,156,0.35)]">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div className="text-left leading-none">
              <p className="text-[15px] font-bold tracking-tight text-white">
                Groww <span className="text-[#00D09C]">GoalAI</span>
                <span className="text-violet-400">.</span>
              </p>
              <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-violet-300/75 mt-0.5">
                3D Advisory Lab
              </p>
            </div>
          </button>

          {/* Center Glass Pill Navigation */}
          <nav
            aria-label="Primary sections"
            className="hidden lg:flex items-center gap-1 rounded-full border border-violet-400/25 bg-[#0e0720]/75 p-1 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
          >
            {navTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPulseTick((t) => t + 1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/90 to-purple-500/80 text-white shadow-[0_0_18px_rgba(147,51,234,0.45)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls + Dual-Track X-Ray Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setXrayMode((v) => !v);
                showKeyToast('X', !xrayMode ? 'Judge X-Ray ON' : 'Judge X-Ray OFF');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-mono font-semibold transition cursor-pointer ${
                xrayMode
                  ? 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                  : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-sky-400/50'
              }`}
              title="Toggle Developer / Judge X-Ray Mode (Key X)"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">X-Ray</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLang((l) => (l === 'en' ? 'hinglish' : 'en'));
                showKeyToast('L', lang === 'en' ? 'Hinglish Mode' : 'English Mode');
              }}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-violet-400/25 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-violet-100 hover:bg-violet-500/15 transition cursor-pointer"
              title="Shortcut: L"
            >
              <Languages className="h-3.5 w-3.5 text-[#00D09C]" />
              {lang === 'en' ? 'EN' : 'Hinglish'}
            </button>

            <button
              type="button"
              onClick={() => setShortcutHudOpen((v) => !v)}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs font-mono text-slate-200 hover:border-violet-400/40 cursor-pointer"
              title="Keyboard Shortcuts (?)"
            >
              <Keyboard className="h-3.5 w-3.5 text-violet-300" />
            </button>

            <button
              type="button"
              onClick={() => loadAaravCase('click')}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Aarav
            </button>
          </div>
        </div>

        {/* X-Ray Legend Ribbon when active */}
        {xrayMode && (
          <div className="mx-auto mt-2 max-w-[1360px] flex flex-wrap items-center justify-center gap-3 rounded-full border border-sky-400/40 bg-[#0b1024]/90 px-4 py-1.5 text-[11px] font-mono backdrop-blur-xl animate-key-toast">
            <span className="font-bold text-white">JUDGE X-RAY LIVE:</span>
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              Blue = Deterministic Math Rules
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#00D09C]">
              <span className="h-2 w-2 rounded-full bg-[#00D09C]" />
              Green = AI / Hinglish Layer
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Red = Hard SEBI Guardrails
            </span>
          </div>
        )}

        {/* Mobile Nav Strip */}
        <div className="mt-2 flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                activeTab === tab.id
                  ? 'bg-violet-600 text-white'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1360px] px-4 sm:px-6 pb-28 pt-3 space-y-8">
        {/* === HERO STAGE === */}
        {activeTab === 'overview' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left: 3D Metallic Orbital Sculpture */}
              <div className="lg:col-span-6 relative flex flex-col items-center">
                <Orbital3DCore
                  fundedPct={activeScenario ? activeScenario.after.fundedPct : plan.fundedPct}
                  activeScenario={activeScenarioId}
                  pulseTick={pulseTick}
                  equityPct={plan.initialSplit.equity}
                  debtPct={plan.initialSplit.debt}
                  savingsPct={plan.initialSplit.savings}
                  pointerNorm={pointerNorm}
                  onUserInteract={(kind) => {
                    setSessionStats((prev) => ({
                      ...prev,
                      cursorEvents: prev.cursorEvents + 1,
                    }));
                    if (kind === 'pulse_3d') showKeyToast('3D', 'Core Resonance Pulse');
                  }}
                />
                <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-center">
                  <div data-xray="math">
                    <p className="text-xl font-bold text-white tabular-nums">
                      {FORMAT_COMPACT_INR(activeScenario ? activeScenario.after.targetCost : plan.targetCost)}
                    </p>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-violet-300/80">
                      Infl-Adj Target
                    </p>
                  </div>
                  <div className="h-7 w-px bg-violet-400/20" />
                  <div data-xray="math">
                    <p className="text-xl font-bold text-[#00D09C] tabular-nums">
                      {(activeScenario ? activeScenario.after.timeToGoal : plan.timeToGoal).projectedDateLabel}
                    </p>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-violet-300/80">
                      Delivery Date
                    </p>
                  </div>
                  <div className="h-7 w-px bg-violet-400/20" />
                  <div data-xray="ai">
                    <p className="text-xl font-bold text-amber-300 tabular-nums">
                      {behaviorScore} pts
                    </p>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-violet-300/80">
                      Behavior Score
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Editorial Headline + CTAs + Meet 3D Consultants Strip */}
              <div className="lg:col-span-6 space-y-5 lg:pl-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/12 px-3.5 py-1 text-[11px] font-mono uppercase tracking-[0.15em] text-violet-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00D09C]" />
                  Time-to-Goal Engine • Anti-Panic Shield
                </div>

                <h1 className="text-4xl sm:text-5xl xl:text-[3.3rem] font-bold tracking-tight leading-[1.06] text-white">
                  Invest with Clarity,
                  <br />
                  <span className="bg-gradient-to-r from-[#C084FC] via-[#A855F7] to-[#00D09C] bg-clip-text text-transparent">
                    Deliver On Time.
                  </span>
                </h1>

                {/* Time-to-Goal Hero Callout */}
                <div
                  data-xray="math"
                  className="inline-flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] px-4 py-2.5 text-xs sm:text-sm"
                >
                  <CalendarClock className="h-4 w-4 text-[#00D09C] shrink-0" />
                  <span className="text-slate-200">
                    <strong className="text-white">{goal.goalName} Delivery:</strong>{' '}
                    <span className="font-mono text-emerald-200 font-semibold">
                      {(activeScenario ? activeScenario.after.timeToGoal : plan.timeToGoal).headline}
                    </span>
                    {plan.timeToGoal.catchUpSipDelta > 0 && !activeScenario && (
                      <span className="text-amber-200">
                        {' '}• Add <strong>+₹{plan.timeToGoal.catchUpSipDelta}/mo</strong> to lock schedule
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => triggerScenario('market_dip', 'click')}
                    className="inline-flex items-center gap-2 rounded-full btn-violet-glow px-5 py-3 text-sm font-semibold text-white cursor-pointer"
                  >
                    Test Panic Dip (Key 1)
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('onboarding')}
                    className="inline-flex items-center gap-2.5 rounded-full border border-violet-400/35 bg-white/[0.04] pl-2 pr-4 py-1.5 text-sm font-medium text-white hover:bg-violet-500/15 transition cursor-pointer"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#120926]">
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                    </span>
                    Voice Hinglish Goal
                  </button>
                </div>

                {/* Quick Summon Bar for Seril, Yukti & Shreya 3D Avatars */}
                <div className="pt-2 space-y-2">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-violet-300/80">
                    Consult Your 3D Personal Avatars (Key C)
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {AVATAR_CONSULTANTS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => summonAvatar(av.id)}
                        className="group flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] pl-1.5 pr-3.5 py-1 hover:border-violet-400/60 hover:bg-violet-500/15 transition cursor-pointer"
                      >
                        <img
                          src={av.imageSrc}
                          alt={av.name}
                          className="h-8 w-8 rounded-full object-cover object-top ring-1 ring-white/25 group-hover:scale-105 transition"
                        />
                        <div className="text-left leading-tight">
                          <p className="text-xs font-bold text-white">{av.name}</p>
                          <p className="text-[9px] font-mono" style={{ color: av.accentHex }}>
                            {av.id === 'seril' ? 'Quant' : av.id === 'yukti' ? 'Anti-Panic' : 'Hinglish'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* === LOWER 3-COLUMN BENTO CARDS === */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: Can-Reach Check */}
              <TiltGlassCard className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div data-xray="math">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15">
                      <Calculator className="h-4 w-4 text-amber-300" />
                    </div>
                    <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-mono text-sky-200">
                      NO-EQUITY CHECK
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">Can-Reach Baseline</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    100% Savings (3%) &amp; 100% Debt (7%) vs. {FORMAT_INR(plan.targetCost)}.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">100% Savings (3% p.a.)</span>
                      <span className="font-mono text-rose-300 tabular-nums">
                        {FORMAT_INR(plan.baseline.savingsOnlyCorpus)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${savFillPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">100% Debt MF (7% p.a.)</span>
                      <span className="font-mono text-sky-300 tabular-nums">
                        {FORMAT_INR(plan.baseline.debtOnlyCorpus)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-400 transition-all duration-500"
                        style={{ width: `${debtFillPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </TiltGlassCard>

              {/* Card 2: Smart Asset-Class Split */}
              <TiltGlassCard className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div data-xray="math">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15">
                      <ShieldCheck className="h-4 w-4 text-[#00D09C]" />
                    </div>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono text-emerald-200">
                      GLIDE PATH
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">Smart Asset-Class Split</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    De-risks Equity to 0% in final 2 months to lock delivery.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="bg-[#00D09C] transition-all duration-500"
                      style={{ width: `${plan.initialSplit.savings}%` }}
                    />
                    <div
                      className="bg-sky-400 transition-all duration-500"
                      style={{ width: `${plan.initialSplit.debt}%` }}
                    />
                    <div
                      className="bg-violet-500 transition-all duration-500"
                      style={{ width: `${plan.initialSplit.equity}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] py-1.5">
                      <p className="text-[10px] font-mono text-emerald-300">Sav</p>
                      <p className="text-sm font-bold text-white">{plan.initialSplit.savings}%</p>
                    </div>
                    <div className="rounded-xl border border-sky-400/20 bg-sky-500/[0.07] py-1.5">
                      <p className="text-[10px] font-mono text-sky-300">Debt</p>
                      <p className="text-sm font-bold text-white">{plan.initialSplit.debt}%</p>
                    </div>
                    <div className="rounded-xl border border-violet-400/25 bg-violet-500/[0.1] py-1.5">
                      <p className="text-[10px] font-mono text-violet-300">Equity*</p>
                      <p className="text-sm font-bold text-white">{plan.initialSplit.equity}%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/10">
                    <span className="text-slate-400">Projected corpus:</span>
                    <span className="font-mono font-bold text-[#00D09C] tabular-nums">
                      {FORMAT_INR(plan.projectedCorpus)} ({Math.round(glideFillPct)}%)
                    </span>
                  </div>
                </div>
              </TiltGlassCard>

              {/* Card 3: Trust Engine ("Why Doing Nothing Is the Right Call") */}
              <TiltGlassCard className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div data-xray="ai">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/40 bg-violet-500/20">
                      <Award className="h-4 w-4 text-[#00D09C]" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-mono text-emerald-200">
                      TRUST ENGINE
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">Hold Steady Score</h2>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    In <strong className="text-[#00D09C]">2 of 6 shocks</strong>, GoalAI advised Aarav <strong className="text-white">NOT to act</strong> — saving him from locking losses &amp; exit loads.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] px-3 py-2">
                    <p className="text-[10px] font-mono text-emerald-300">Behavior Score</p>
                    <p className="font-mono font-bold text-white text-lg">{behaviorScore}/100</p>
                  </div>
                  <div className="rounded-xl border border-violet-400/25 bg-violet-500/[0.08] px-3 py-2">
                    <p className="text-[10px] font-mono text-violet-300">Panics Stopped</p>
                    <p className="font-mono font-bold text-amber-300 text-lg">{panicPreventedCount}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300">
                  <span><span className="kbd-cap">X</span> X-Ray</span>
                  <span><span className="kbd-cap">C</span> Avatars</span>
                  <span><span className="kbd-cap">N</span> Postman</span>
                  <span><span className="kbd-cap">1–6</span> Shocks</span>
                </div>
              </TiltGlassCard>
            </div>
          </section>
        )}

        {/* === WHATSAPP FORWARD / FINFLUENCER FACT-CHECKER === */}
        {(activeTab === 'overview' || activeTab === 'scenarios') && (
          <section id="fact-checker" className="space-y-3">
            <TipFactChecker
              goal={goal}
              lang={lang}
              xrayMode={xrayMode}
              onTipChecked={(res: TipFactCheckResult) => {
                setBehaviorScore((s) => Math.min(100, s + 10));
                setPanicPreventedCount((c) => c + 1);
                setPulseTick((t) => t + 1);
                pushLog({
                  category: 'tip',
                  title: `Fact-Checked Tip: ${res.verdict}`,
                  detail: `"${res.claim.slice(0, 60)}" → +${res.extraDaysDelay} days delay avoided`,
                  badge: 'SHIELD +10',
                });
                showKeyToast('SHIELD', `${res.verdict} (+10 Score)`);
              }}
              onOpenAvatar={(id, prompt) => summonAvatar(id, prompt)}
            />
          </section>
        )}

        {/* === SCENARIO CONTROL BAR === */}
        {(activeTab === 'overview' || activeTab === 'scenarios' || activeTab === 'glidepath') && (
          <section id="scenario-bar" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
                  Moments That Matter • Press Keys 1–6
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Scenario Simulator (Delivery Date Impact)
                </h2>
              </div>
              {activeScenarioId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveScenarioId(null);
                    setApiScenario(null);
                    setApiExplanation(null);
                  }}
                  className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear Active Shock
                </button>
              )}
            </div>

            <div data-xray="math" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {SCENARIO_DEFINITIONS.map((sc) => {
                const Icon = SCENARIO_ICONS[sc.id];
                const isSelected = activeScenarioId === sc.id;
                const badge = appliedBadges[sc.id];
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => triggerScenario(sc.id, 'click')}
                    className={`group relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition duration-200 cursor-pointer backdrop-blur-xl ${
                      isSelected
                        ? 'border-violet-400 bg-violet-600/20 shadow-[0_0_28px_rgba(147,51,234,0.38)] -translate-y-0.5'
                        : 'border-violet-500/20 bg-[#0f0820]/75 hover:border-violet-400/50 hover:bg-[#190e35]/85 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2 mb-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06]"
                        style={{ color: sc.accentHex }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="kbd-cap">{sc.hotkey}</span>
                    </div>
                    <p className="text-xs font-bold text-white leading-tight">{sc.shortTitle}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sc.subtitle}</p>
                    {badge && (
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[9px] font-mono text-emerald-200">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Scenario Before/After Time-to-Goal Ribbon */}
            {activeScenario && (
              <TiltGlassCard className="p-4 sm:p-5 border-violet-400/40" maxTilt={1.4}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-violet-400/40 bg-violet-500/20 px-2.5 py-0.5 text-[10px] font-mono uppercase text-violet-100">
                        {activeScenario.definition.title}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          activeScenario.action === 'Hold Steady / Do Nothing'
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                            : activeScenario.action === 'Rebalance'
                              ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                              : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                        }`}
                      >
                        {activeScenario.action === 'Hold Steady / Do Nothing'
                          ? 'Trust Call: Hold Steady ✓'
                          : activeScenario.action}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200">
                      <strong className="text-[#00D09C] font-mono">
                        {activeScenario.after.timeToGoal.headline}
                      </strong>{' '}
                      — {activeScenario.deterministicReason}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        summonAvatar(
                          activeScenario.definition.suggestedAvatar,
                          `Walk me through ${activeScenario.definition.title} for my ${goal.goalName}`
                        )
                      }
                      className="rounded-full border border-violet-400/35 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-100 hover:bg-violet-500/25 cursor-pointer"
                    >
                      Ask{' '}
                      {activeScenario.definition.suggestedAvatar.charAt(0).toUpperCase() +
                        activeScenario.definition.suggestedAvatar.slice(1)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="rounded-full btn-emerald-glow px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Open Consent Card
                    </button>
                  </div>
                </div>
              </TiltGlassCard>
            )}
          </section>
        )}

        {/* === VOICE-FIRST HINGLISH & CATEGORY INFLATION STUDIO === */}
        {(activeTab === 'onboarding' || activeTab === 'overview') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300">
                  Modules 3 &amp; 6 • Voice Hinglish + Live Category Inflation
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Tier-2/3 Voice Goal Builder &amp; Inflation Bands
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Shortcut: <span className="kbd-cap">G</span> focuses voice input
              </span>
            </div>

            <GoalOnboardingStudio
              goal={goal}
              xrayMode={xrayMode}
              onUpdateGoal={handleUpdateGoal}
              onGoalParsed={(_prompt, parsed: ParsedGoalResult) => {
                setSessionStats((prev) => ({
                  ...prev,
                  keyEvents: prev.keyEvents + 1,
                }));
                setPulseTick((t) => t + 1);
                showKeyToast('VOICE', `Parsed ${parsed.goalName}`);
              }}
            />
          </section>
        )}

        {/* === GLIDE PATH CHARTS === */}
        {(activeTab === 'glidepath' || activeTab === 'overview' || activeTab === 'scenarios') && (
          <section data-xray="math" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-violet-300">
                  Deterministic Allocation Engine
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Glide Path Visualization &amp; Projection Table
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[11px] font-mono text-sky-200">
                <Cpu className="h-3.5 w-3.5" />
                r_m = (1 + r_a)^(1/12) − 1
              </span>
            </div>

            <GlidePathCharts
              plan={plan}
              activeScenario={activeScenario}
              scrubMonth={scrubMonth}
              onScrubMonth={setScrubMonth}
            />
          </section>
        )}

        {/* === JUDGE / ADMIN MODE === */}
        {(activeTab === 'judge' || activeTab === 'overview') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300">
                  Admin / Judge Mode • Dual-Track Live Audit
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Architecture, Unit Economics &amp; Trust Telemetry
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Shortcut: <span className="kbd-cap">M</span> Judge • <span className="kbd-cap">X</span> X-Ray
              </span>
            </div>

            <JudgeModePanel
              behaviorScore={behaviorScore}
              panicPreventedCount={panicPreventedCount}
              xrayMode={xrayMode}
              sessionStats={sessionStats}
              sessionLog={sessionLog}
            />
          </section>
        )}

        {/* === SEBI GUARDRAIL FOOTER === */}
        <footer
          data-xray="sebi"
          className="rounded-2xl border border-rose-400/25 bg-[#0b0618]/85 px-5 py-4 text-xs leading-relaxed text-slate-400"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <p>
                <strong className="text-slate-200">Educational Prototype &amp; Hard SEBI Guardrails:</strong>{' '}
                Groww GoalAI stays strictly at the asset-class level (Savings / Debt / Equity) — zero stock tips, zero F&amp;O/crypto speculation, zero unconsented trades. Annual compounding excludes taxes, expense ratios &amp; exit loads. Equity ({(goal.assumptions.equityAnnual * 100).toFixed(0)}%) is hypothetical/variable.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-mono text-violet-300">
              <AlertTriangle className="h-3.5 w-3.5 text-[#00D09C]" />
              Zero auto-execution
            </div>
          </div>
        </footer>
      </main>

      {/* === 3D PERSONAL AVATAR CONSULTANTS: SERIL, YUKTI, SHREYA === */}
      <AvatarConsultantDock
        open={avatarOpen}
        activeAvatar={activeAvatar}
        seedPrompt={avatarSeedPrompt}
        goal={goal}
        activeScenarioId={activeScenarioId}
        lang={lang}
        onSelectAvatar={(id) => {
          setActiveAvatar(id);
          setAvatarSeedPrompt(null);
          pushLog({
            category: 'avatar',
            title: `Switched 3D Consultant → ${id.toUpperCase()}`,
            detail: `Interactive dialogue box transitioned to ${id}`,
            badge: 'AVATAR 3D',
          });
        }}
        onOpen={() => setAvatarOpen(true)}
        onClose={() => setAvatarOpen(false)}
        onAvatarMessage={(avatarId, userText) => {
          pushLog({
            category: 'avatar',
            title: `Consulted ${avatarId.charAt(0).toUpperCase() + avatarId.slice(1)}`,
            detail: userText.slice(0, 72),
            badge: '3D CHAT',
          });
        }}
      />

      {/* === INTERACTIVE POSTMAN BREAKING NEWS & ADMIN UPDATE POP-UP === */}
      <PostmanDispatchPopup
        open={postmanOpen}
        readIds={readDispatchIds}
        onToggleOpen={() => setPostmanOpen((v) => !v)}
        onMarkRead={handleMarkDispatchRead}
        onSimulateScenario={(scId) => triggerScenario(scId, 'click')}
        onConsultAvatar={(avId, prompt) => summonAvatar(avId, prompt)}
      />

      {/* === ACCESSIBLE NATIVE CONSENT MODAL === */}
      <ConsentModal
        open={modalOpen}
        goal={goal}
        scenario={activeScenario}
        explanation={activeExplanation}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'hinglish' : 'en'))}
        onApprove={handleApproveConsent}
        onHold={handleHoldConsent}
        onClose={() => setModalOpen(false)}
      />

      {/* === KEYBOARD SHORTCUTS HUD (?) === */}
      {shortcutHudOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShortcutHudOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-violet-400/40 bg-[#100824]/95 p-6 shadow-[0_24px_90px_rgba(124,58,237,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-[#00D09C]" />
                Interactive Keyboard Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShortcutHudOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                ['1 – 6', 'Trigger Moments That Matter shock + Consent Card'],
                ['X', 'Toggle Dual-Track Judge X-Ray Mode'],
                ['C', 'Open / close 3D Avatars (Seril, Yukti, Shreya)'],
                ['N', 'Open / close Postman News & Admin Dispatch'],
                ['← / →', 'Scrub Glide-Path month backward / forward'],
                ['Space', 'Fire resonance pulse through 3D orbital core'],
                ['L', 'Toggle English ↔ Hinglish plain explanations'],
                ['G', 'Jump to Voice-First Hinglish Goal Studio'],
                ['M', 'Toggle Admin / Judge Mode view'],
                ['A / R', 'Reset & reload Aarav (Indore) sample case'],
                ['?', 'Show or hide this keyboard overlay'],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <span className="text-slate-300">{desc}</span>
                  <span className="kbd-cap shrink-0">{k}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === LIVE KEY-PRESS FEEDBACK TOAST (Centered below header — zero dock overlap) === */}
      {keyToast && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-key-toast flex items-center gap-2.5 rounded-full border border-violet-400/45 bg-[#120829]/95 px-4 py-1.5 shadow-[0_12px_40px_rgba(124,58,237,0.5)] backdrop-blur-xl">
          <span className="kbd-cap bg-violet-500/30 border-violet-300/60 text-white">
            {keyToast.key}
          </span>
          <span className="text-xs font-medium text-violet-100 whitespace-nowrap">{keyToast.label}</span>
        </div>
      )}
    </div>
  );
}
