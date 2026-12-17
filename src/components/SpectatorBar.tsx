"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Send } from "lucide-react";
import type { LiveReaction } from "@/types/game";

const QUICK_REACTIONS = [
  { emoji: "👑", label: "欧皇" },
  { emoji: "🔥", label: "炸裂" },
  { emoji: "💀", label: "寄了" },
  { emoji: "😂", label: "笑死" },
  { emoji: "👏", label: "稳了" },
  { emoji: "🏀", label: "绝杀" },
];

interface SpectatorBarProps {
  reactions: LiveReaction[];
  onSendReaction: (kind: "emoji" | "danmaku", content: string) => void;
}

export function SpectatorBar({ reactions, onSendReaction }: SpectatorBarProps) {
  const [text, setText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendReaction("danmaku", trimmed);
    setText("");
  };

  return (
    <>
      {/* Floating Live Overlay (non-blocking) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 mx-auto max-w-4xl overflow-hidden px-4">
        <div className="flex flex-col items-end gap-1.5">
          <AnimatePresence>
            {reactions.slice(-6).map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 40, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.95 }}
                transition={{ duration: 0.35 }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/80 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md"
              >
                <span className="text-[10px] font-bold text-amber-300">
                  {item.sender}
                </span>
                <span className={item.kind === "emoji" ? "text-base" : "text-slate-100"}>
                  {item.content}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Spectator Interactive Strip */}
      <div className="glass-stage mt-4 rounded-2xl p-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Quick Emoji Reactions */}
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:pb-0">
            {QUICK_REACTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onSendReaction("emoji", `${item.emoji} ${item.label}`)}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:bg-amber-500/15 hover:text-amber-100 active:scale-95"
              >
                <span>{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Danmaku Input */}
          <form onSubmit={handleSubmit} className="flex flex-1 max-w-md items-center gap-2">
            <div className="relative flex-1">
              <MessageSquare className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                maxLength={40}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="发条观战弹幕互动..."
                className="w-full rounded-xl border border-white/10 bg-slate-950/75 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!text.trim()}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              发送
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
