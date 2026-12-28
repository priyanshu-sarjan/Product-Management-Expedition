'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { AVATAR_CONSULTANTS } from '@/lib/personas';
import type {
  AvatarId,
  GoalProfile,
  LanguageMode,
  ScenarioId,
} from '@/lib/types';

interface AvatarConsultantDockProps {
  open: boolean;
  activeAvatar: AvatarId;
  seedPrompt: string | null;
  goal: GoalProfile;
  activeScenarioId: ScenarioId | null;
  lang: LanguageMode;
  onSelectAvatar: (id: AvatarId) => void;
  onOpen: () => void;
  onClose: () => void;
  onAvatarMessage: (avatarId: AvatarId, userText: string) => void;
}

interface ChatMsg {
  role: 'user' | 'avatar';
  avatarId: AvatarId;
  text: string;
}

/**
 * Floating 3D Personal Avatar Consultant Dialogue Box featuring:
 * Seril (Quant), Yukti (Anti-Panic), and Shreya (Hinglish Growth Buddy).
 */
export function AvatarConsultantDock({
  open,
  activeAvatar,
  seedPrompt,
  goal,
  activeScenarioId,
  lang,
  onSelectAvatar,
  onOpen,
  onClose,
  onAvatarMessage,
}: AvatarConsultantDockProps) {
  const consultant =
    AVATAR_CONSULTANTS.find((a) => a.id === activeAvatar) ?? AVATAR_CONSULTANTS[0];

  const [messages, setMessages] = useState<Record<AvatarId, ChatMsg[]>>({
    seril: [
      {
        role: 'avatar',
        avatarId: 'seril',
        text: AVATAR_CONSULTANTS[0].greeting.en,
      },
    ],
    yukti: [
      {
        role: 'avatar',
        avatarId: 'yukti',
        text: AVATAR_CONSULTANTS[1].greeting.en,
      },
    ],
    shreya: [
      {
        role: 'avatar',
        avatarId: 'shreya',
        text: AVATAR_CONSULTANTS[2].greeting.hinglish,
      },
    ],
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastSeedRef = useRef<string | null>(null);

  const sendMessage = async (textToSend?: string, targetAvatar?: AvatarId) => {
    const id = targetAvatar ?? activeAvatar;
    const text = (textToSend ?? input).trim();
    if (!text) return;

    setInput('');
    setSending(true);
    setMessages((prev) => ({
      ...prev,
      [id]: [...prev[id], { role: 'user', avatarId: id, text }],
    }));
    onAvatarMessage(id, text);

    try {
      const res = await fetch('/api/avatar-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avatarId: id,
          message: text,
          goal,
          scenarioId: activeScenarioId ?? undefined,
          lang,
        }),
      });
      const data = await res.json();
      setMessages((prev) => ({
        ...prev,
        [id]: [
          ...prev[id],
          {
            role: 'avatar',
            avatarId: id,
            text: data.reply ?? 'Let me double-check the math engine and get back to you!',
          },
        ],
      }));
    } catch {
      setMessages((prev) => ({
        ...prev,
        [id]: [
          ...prev[id],
          {
            role: 'avatar',
            avatarId: id,
            text: 'Connection hiccup — try again in a second!',
          },
        ],
      }));
    } finally {
      setSending(false);
    }
  };

  // Auto-send contextual prompt when opened from Fact-Checker / Scenario / Postman
  useEffect(() => {
    if (!open) {
      lastSeedRef.current = null;
      return;
    }
    if (open && seedPrompt && seedPrompt !== lastSeedRef.current) {
      lastSeedRef.current = seedPrompt;
      sendMessage(seedPrompt, activeAvatar);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, seedPrompt, activeAvatar]);

  // Cancel any active speech synthesis when unmounting
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, activeAvatar, sending]);

  const speakLatest = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const list = messages[activeAvatar];
    const lastAi = [...list].reverse().find((m) => m.role === 'avatar');
    if (!lastAi) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(lastAi.text.replace(/^\[.*?\]\s*/, ''));
    utter.lang = lang === 'hinglish' ? 'en-IN' : 'en-IN';
    utter.rate = 1.02;
    utter.pitch = activeAvatar === 'seril' ? 0.94 : 1.08;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  };

  if (!open) {
    return (
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpen}
          className="group relative flex items-center gap-2.5 rounded-full border border-violet-400/45 bg-[#110726]/92 pl-2 pr-4 py-1.5 shadow-[0_14px_45px_rgba(124,58,237,0.48)] backdrop-blur-xl hover:scale-[1.03] transition cursor-pointer"
          aria-label="Open 3D Consultant Avatars: Seril, Yukti, Shreya"
        >
          <div className="flex -space-x-2.5">
            {AVATAR_CONSULTANTS.map((av) => (
              <img
                key={av.id}
                src={av.imageSrc}
                alt={av.name}
                className="h-9 w-9 rounded-full object-cover object-top ring-2 ring-[#110726] group-hover:scale-105 transition"
              />
            ))}
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-bold text-white flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00D09C] animate-pulse" />
              Ask Seril, Yukti, Shreya
            </p>
            <p className="text-[10px] font-mono text-violet-300">3D Avatar Desk • C</p>
          </div>
        </button>
      </div>
    );
  }

  const activeThread = messages[activeAvatar];

  return (
    <div
      data-xray="ai"
      className="fixed bottom-4 left-4 z-50 w-[min(390px,calc(100vw-2rem))] animate-avatar-enter"
    >
      <div className="rounded-3xl border border-violet-400/40 bg-gradient-to-b from-[#160b32]/96 via-[#0c061c]/98 to-[#070312]/98 shadow-[0_28px_100px_rgba(124,58,237,0.55)] backdrop-blur-2xl overflow-hidden">
        {/* Switcher Strip: Enter Seril, Yukti, or Shreya */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 bg-white/[0.03]">
          <div className="flex items-center gap-1.5">
            {AVATAR_CONSULTANTS.map((av) => {
              const selected = av.id === activeAvatar;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onSelectAvatar(av.id)}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    selected
                      ? 'bg-violet-600/35 text-white border border-violet-400/60 shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                      : 'text-slate-400 border border-transparent hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <img
                    src={av.imageSrc}
                    alt={av.name}
                    className="h-5 w-5 rounded-full object-cover object-top"
                  />
                  {av.name}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Minimize avatar desk"
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Interactive Avatar Stage */}
        <div
          key={activeAvatar}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          className="relative px-4 pt-4 pb-3 flex items-center gap-4 border-b border-white/10 animate-avatar-enter overflow-hidden"
        >
          {/* Ambient radial aura behind avatar */}
          <div
            className="pointer-events-none absolute -left-8 -top-8 h-36 w-36 rounded-full blur-2xl opacity-45"
            style={{ backgroundColor: consultant.accentHex }}
          />

          {/* 3D Tilting Portrait Medallion */}
          <div
            className="relative shrink-0 transition-transform duration-150 ease-out"
            style={{
              transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(14px)`,
            }}
          >
            <div
              className={`rounded-2xl p-[2.5px] bg-gradient-to-tr ${consultant.ringGradient} shadow-[0_12px_32px_rgba(147,51,234,0.45)]`}
            >
              <img
                src={consultant.imageSrc}
                alt={`${consultant.name} — ${consultant.title}`}
                className="h-20 w-20 rounded-[14px] object-cover object-top bg-[#090414]"
              />
            </div>
            <span
              className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0c061c]"
              style={{ backgroundColor: consultant.accentHex }}
            >
              <Sparkles className="h-2.5 w-2.5 text-[#05030b]" />
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-base font-bold text-white tracking-tight">
                {consultant.name}
              </h4>
              <button
                type="button"
                onClick={speakLatest}
                title="Play avatar voice reply"
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono transition cursor-pointer ${
                  speaking
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/[0.05] text-slate-300 hover:text-white'
                }`}
              >
                <Volume2 className="h-3 w-3" />
                {speaking ? 'Speaking' : 'Speak'}
              </button>
            </div>
            <p className="text-[11px] font-semibold" style={{ color: consultant.accentHex }}>
              {consultant.title}
            </p>
            <p className="text-[11px] text-slate-400 leading-snug">
              {consultant.specialty}
            </p>
          </div>
        </div>

        {/* Live Consultation Dialogue */}
        <div
          ref={scrollRef}
          className="max-h-[210px] overflow-y-auto px-4 py-3 space-y-2.5"
        >
          {activeThread.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-violet-600/30 border border-violet-400/35 text-white'
                  : 'mr-4 bg-white/[0.05] border border-white/10 text-slate-200'
              }`}
            >
              {msg.text}
            </div>
          ))}
          {sending && (
            <div className="mr-8 flex items-center gap-1.5 rounded-2xl bg-white/[0.04] border border-violet-400/20 px-3.5 py-2 text-[11px] font-mono text-violet-300">
              <Bot className="h-3.5 w-3.5 animate-pulse" />
              <span>{consultant.name} is checking math rules…</span>
            </div>
          )}
        </div>

        {/* Quick Consultation Chips */}
        <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto">
          {consultant.quickPrompts.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendMessage(chip)}
              className="shrink-0 rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-[10px] text-violet-200 hover:bg-violet-500/25 transition cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2 border-t border-white/10 p-3 bg-[#090414]/90"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${consultant.name} (${lang === 'hinglish' ? 'Hinglish' : 'EN'})…`}
            className="flex-1 rounded-xl border border-violet-400/30 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00D09C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            aria-label="Send message to consultant"
            className="flex h-8 w-8 items-center justify-center rounded-xl btn-violet-glow text-white cursor-pointer disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
