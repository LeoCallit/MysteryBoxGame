"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Crown, Lock, Sparkles, Star, X } from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { soundEngine } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { RARITY_THEMES, type PickPublic } from "@/types/game";

interface RevealModalProps {
  pick: PickPublic | null;
  teamAName: string;
  teamBName: string;
  isReplayInspect?: boolean;
  onClose: () => void;
}

export function RevealModal({
  pick,
  teamAName,
  teamBName,
  isReplayInspect = false,
  onClose,
}: RevealModalProps) {
  const [stage, setStage] = useState<"shaking" | "revealed">("shaking");
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const pickId = pick?.id ?? null;
  const pickStars = pick?.player.stars ?? 3;

  useEffect(() => {
    if (!pickId) return;

    if (isReplayInspect) {
      setStage("revealed");
      return;
    }

    setStage("shaking");
    soundEngine.playBoxShake();

    const revealTimer = setTimeout(() => {
      setStage("revealed");
      soundEngine.playReveal(pickStars);

      if (pickStars === 5) {
        confetti({
          particleCount: 95,
          spread: 80,
          origin: { x: 0.25, y: 0.55 },
          colors: ["#F59E0B", "#FEF08A", "#FFFFFF", "#FB923C"],
        });
        confetti({
          particleCount: 95,
          spread: 80,
          origin: { x: 0.75, y: 0.55 },
          colors: ["#F59E0B", "#FEF08A", "#FFFFFF", "#FB923C"],
        });
      } else if (pickStars === 4) {
        confetti({
          particleCount: 50,
          spread: 65,
          origin: { x: 0.5, y: 0.55 },
          colors: ["#A855F7", "#E9D5FF", "#38BDF8"],
        });
      }
    }, 620);

    const autoCloseMs = pickStars === 5 ? 3600 : 2600;
    const closeTimer = setTimeout(() => {
      onCloseRef.current();
    }, autoCloseMs);

    return () => {
      clearTimeout(revealTimer);
      clearTimeout(closeTimer);
    };
  }, [pickId, pickStars, isReplayInspect]);

  if (!pick) return null;

  const theme = RARITY_THEMES[pick.player.stars];
  const isTeamA = pick.team === "A";
  const teamLabel = isTeamA ? teamAName : teamBName;

  return (
    <AnimatePresence>
      <motion.div
        key={pick.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => onCloseRef.current()}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4 backdrop-blur-md"
      >
        {/* Spotlight Aura & Radiant Conic Rays for 4★ / 5★ */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{
            scale: stage === "revealed" ? 1.4 : 0.85,
            opacity: stage === "revealed" ? 0.6 : 0.25,
          }}
          transition={{ duration: 0.45 }}
          className="pointer-events-none absolute h-[460px] w-[460px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${theme.accentHex}, transparent 68%)`,
          }}
        />

        {stage === "revealed" && pick.player.stars >= 4 && (
          <motion.div
            initial={{ opacity: 0, rotate: 0 }}
            animate={{ opacity: 0.22, rotate: 180 }}
            transition={{ duration: 8, ease: "linear", repeat: Infinity }}
            className="pointer-events-none absolute h-[540px] w-[540px] rounded-full"
            style={{
              background: `repeating-conic-gradient(from 0deg, ${theme.accentHex} 0deg 10deg, transparent 10deg 26deg)`,
              maskImage: "radial-gradient(circle, black 25%, transparent 68%)",
              WebkitMaskImage: "radial-gradient(circle, black 25%, transparent 68%)",
            }}
          />
        )}

        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 w-full max-w-sm"
        >
          {stage === "shaking" ? (
            <motion.div
              key="shaking-box"
              initial={{ scale: 0.78, opacity: 0 }}
              animate={{
                scale: [0.95, 1.08, 0.98, 1.14],
                rotate: [0, -7, 7, -9, 9, -4, 4, 0],
                opacity: 1,
              }}
              transition={{ duration: 0.62, ease: "easeInOut" }}
              className="mx-auto flex h-80 w-64 flex-col items-center justify-center rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#1C2742] via-[#10182C] to-[#080C17] shadow-[0_0_75px_rgba(245,158,11,0.45)] prizm-foil"
            >
              <Lock className="mb-3 h-7 w-7 text-amber-300 animate-bounce" />
              <div className="font-display text-6xl font-black text-white">
                #{String(pick.boxIndex).padStart(2, "0")}
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-bold tracking-widest text-amber-200">
                <Sparkles className="h-3.5 w-3.5 animate-spin" />
                正在开启盲盒...
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="revealed-card"
              initial={{ rotateY: 95, scale: 0.72, opacity: 0 }}
              animate={{ rotateY: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 18 }}
              className={cn(
                "relative overflow-hidden rounded-3xl",
                pick.player.stars === 5
                  ? "p-[2.5px] mythic-gold-ring shadow-[0_0_80px_rgba(245,158,11,0.7)]"
                  : cn("border-2", theme.cardBorder, theme.glowShadow)
              )}
            >
              <div
                className={cn(
                  "relative overflow-hidden rounded-[22px] bg-gradient-to-b p-6 text-center",
                  theme.cardBg
                )}
              >
                <div className="pointer-events-none absolute inset-0 prizm-foil opacity-75" />
                <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/22 to-transparent animate-shimmer" />

                <button
                  type="button"
                  onClick={() => onCloseRef.current()}
                  className="absolute right-3.5 top-3.5 z-20 rounded-full border border-white/15 bg-black/40 p-1.5 text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="relative z-10 flex flex-col items-center">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black tracking-[0.18em]",
                      theme.badgeBg,
                      theme.badgeText
                    )}
                  >
                    {pick.player.stars === 5 && (
                      <Crown className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                    )}
                    {theme.englishTag}
                  </span>

                  <div className={cn("mt-3 flex items-center gap-1", theme.badgeText)}>
                    {Array.from({ length: pick.player.stars }).map((_, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ scale: 0, rotate: -35 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ delay: 0.07 * idx, type: "spring" }}
                      >
                        <Star className="h-5 w-5 fill-current drop-shadow" />
                      </motion.div>
                    ))}
                  </div>

                  <div className="mt-4">
                    <JerseyBadge
                      name={pick.player.name}
                      stars={pick.player.stars}
                      jerseyNumber={pick.player.jerseyNumber}
                      position={pick.player.position}
                      avatarUrl={pick.player.avatarUrl}
                      team={pick.team}
                      size="xl"
                    />
                  </div>

                  <h2 className="mt-4 text-3xl font-black tracking-tight text-white">
                    {pick.player.name}
                  </h2>

                  <div className="mt-1.5 flex items-center gap-2 text-xs font-bold text-slate-300">
                    <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5">
                      {pick.player.position || "全能"}
                    </span>
                    {pick.player.jerseyNumber && (
                      <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono">
                        #{pick.player.jerseyNumber}
                      </span>
                    )}
                    <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-slate-400">
                      盲盒 #{String(pick.boxIndex).padStart(2, "0")}
                    </span>
                  </div>

                  {pick.player.bio && (
                    <p className="mt-3.5 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-xs leading-relaxed text-slate-200">
                      “{pick.player.bio}”
                    </p>
                  )}

                  <div
                    className={cn(
                      "mt-5 flex w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-black",
                      isTeamA
                        ? "border-red-400/50 bg-red-500/20 text-red-100"
                        : "border-blue-400/50 bg-blue-500/20 text-blue-100"
                    )}
                  >
                    <span>加入 {teamLabel}</span>
                    <span className="font-mono">第 {pick.pickOrder} / 20 签</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCloseRef.current()}
                    className="mt-4 text-[11px] font-semibold text-slate-400 hover:text-white"
                  >
                    点击任意空白处关闭
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
