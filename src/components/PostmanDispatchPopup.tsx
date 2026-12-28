'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Mail,
  MailOpen,
  Megaphone,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { POSTMAN_DISPATCHES } from '@/lib/personas';
import type { AvatarId, PostmanNewsItem, ScenarioId } from '@/lib/types';

interface PostmanDispatchPopupProps {
  open: boolean;
  readIds: string[];
  onToggleOpen: () => void;
  onMarkRead: (item: PostmanNewsItem) => void;
  onSimulateScenario: (scenarioId: ScenarioId) => void;
  onConsultAvatar: (avatarId: AvatarId, prompt: string) => void;
}

/**
 * Interactive "Postman" Avatar Popup Window delivering Company/Admin broadcasts,
 * breaking macro/inflation news & credible source citations to all app users.
 */
export function PostmanDispatchPopup({
  open,
  readIds,
  onToggleOpen,
  onMarkRead,
  onSimulateScenario,
  onConsultAvatar,
}: PostmanDispatchPopupProps) {
  const [selected, setSelected] = useState<PostmanNewsItem>(POSTMAN_DISPATCHES[0]);
  const unreadCount = POSTMAN_DISPATCHES.filter((m) => !readIds.includes(m.id)).length;

  const openMessage = (item: PostmanNewsItem) => {
    setSelected(item);
    onMarkRead(item);
  };

  if (!open) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => {
            onToggleOpen();
            onMarkRead(POSTMAN_DISPATCHES[0]);
          }}
          className="animate-postman-bounce relative flex items-center gap-2.5 rounded-full border border-amber-400/50 bg-gradient-to-r from-[#23103b]/95 to-[#120826]/95 pl-3 pr-4 py-2 shadow-[0_14px_45px_rgba(245,158,11,0.34)] backdrop-blur-xl hover:scale-105 transition cursor-pointer"
          aria-label="Open GoalAI Postman Dispatch & Admin News"
        >
          {/* Stylized Postman Badge Icon */}
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-[#120826] shadow-inner">
            <Mail className="h-4.5 w-4.5" />
          </span>
          <div className="text-left leading-tight">
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              Postman Dispatch
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-mono text-white">
                  {unreadCount} NEW
                </span>
              )}
            </p>
            <p className="text-[10px] font-mono text-amber-200/90">News & Admin • Key N</p>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(440px,calc(100vw-2rem))] animate-avatar-enter">
      <div className="rounded-3xl border border-amber-400/45 bg-gradient-to-b from-[#1a0d32]/96 via-[#0c061c]/98 to-[#070312] shadow-[0_28px_100px_rgba(245,158,11,0.28)] backdrop-blur-2xl overflow-hidden">
        {/* Envelope Dispatch Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-amber-500/15 via-violet-500/15 to-transparent px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#0c061c] shadow-lg">
              <Megaphone className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                GoalAI Postman Dispatch
                <Radio className="h-3 w-3 text-[#00D09C] animate-pulse" />
              </h4>
              <p className="text-[10px] font-mono text-amber-200/80">
                Company Broadcasts • Verified Market Sources
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label="Close Postman window"
            className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message List Pills */}
        <div className="max-h-[155px] overflow-y-auto divide-y divide-white/[0.06] border-b border-white/10">
          {POSTMAN_DISPATCHES.map((item) => {
            const isRead = readIds.includes(item.id);
            const active = selected.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openMessage(item)}
                className={`w-full flex items-start gap-2.5 px-4 py-2.5 text-left transition cursor-pointer ${
                  active ? 'bg-amber-500/12' : 'hover:bg-white/[0.04]'
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {isRead ? (
                    <MailOpen className="h-4 w-4 text-slate-500" />
                  ) : (
                    <Bell className="h-4 w-4 text-amber-300" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        item.tag === 'ADMIN UPDATE'
                          ? 'bg-violet-500/20 text-violet-200'
                          : item.tag === 'SEBI NOTICE'
                            ? 'bg-rose-500/20 text-rose-200'
                            : item.tag === 'BEHAVIOR TIP'
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : 'bg-amber-500/20 text-amber-200'
                      }`}
                    >
                      {item.tag}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{item.timestamp}</span>
                  </div>
                  <p className={`text-xs mt-1 truncate ${isRead ? 'text-slate-300' : 'text-white font-semibold'}`}>
                    {item.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Opened Envelope Reader Body */}
        <div className="p-4 space-y-3 bg-[#0b0517]/70">
          <div className="space-y-1">
            <h5 className="text-sm font-bold text-white leading-snug">{selected.title}</h5>
            <p className="text-[10px] font-mono text-sky-300 flex items-center gap-1">
              <CheckCheck className="h-3 w-3 text-[#00D09C]" />
              Source: {selected.source}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-slate-200">{selected.body}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {selected.linkedScenarioId && (
              <button
                type="button"
                onClick={() => {
                  onSimulateScenario(selected.linkedScenarioId!);
                  onToggleOpen();
                }}
                className="inline-flex items-center gap-1.5 rounded-full btn-emerald-glow px-3.5 py-1.5 text-[11px] font-bold cursor-pointer"
              >
                Simulate Impact
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onConsultAvatar(
                  selected.recommendedAvatar,
                  `Explain this news update for my goal: "${selected.title}"`
                );
                onToggleOpen();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3.5 py-1.5 text-[11px] font-semibold text-violet-100 hover:bg-violet-500/25 transition cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Discuss with {selected.recommendedAvatar.charAt(0).toUpperCase() + selected.recommendedAvatar.slice(1)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
