"use client";

import React from "react";
import { motion } from "framer-motion";
import { Crown, Lock, Sparkles } from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { cn } from "@/lib/utils";
import { RARITY_THEMES, type PickPublic, type TeamSide } from "@/types/game";

interface MysteryBoxCardProps {
  boxIndex: number;
  pick?: PickPublic;
  canPick: boolean;
  isPicking: boolean;
  activeTurnTeam: TeamSide | null;
  teamAName: string;
  teamBName: string;
  onSelect: (boxIndex: number) => void;
  onInspectPick?: (pick: PickPublic) => void;
}

export function MysteryBoxCard({
  boxIndex,
  pick,
  canPick,
  isPicking,
  activeTurnTeam,
  teamAName,
  teamBName,
  onSelect,
  onInspectPick,
}: MysteryBoxCardProps) {
  const paddedIndex = String(boxIndex).padStart(2, "0");

  // 已拆开状态：精致稀有度球星微卡
  if (pick) {
    const theme = RARITY_THEMES[pick.player.stars];
    const isTeamA = pick.team === "A";
    const isMythic = pick.player.stars === 5;

    return (
      <motion.button
        type="button"
        layout
        initial={{ rotateY: 90, scale: 0.88, opacity: 0.3 }}
        animate={{ rotateY: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        onClick={() => onInspectPick?.(pick)}
        title={`${pick.player.name} (${pick.player.stars}★) - ${
          isTeamA ? teamAName : teamBName
        } 第${pick.pickOrder}签${pick.player.bio ? `：${pick.player.bio}` : ""}`}
        className={cn(
          "group relative w-full text-left rounded-2xl transition-transform hover:-translate-y-0.5 focus:outline-none",
          isMythic ? "p-[1.5px] mythic-gold-ring shadow-[0_0_24px_rgba(245,158,11,0.35)]" : ""
        )}
      >
        <div
          className={cn(
            "relative flex h-[98px] sm:h-[126px] flex-col justify-between overflow-hidden rounded-[14px] sm:rounded-[15px] bg-gradient-to-b p-1.5 sm:p-2.5",
            !isMythic && cn("border", theme.cardBorder),
            theme.cardBg
          )}
        >
          <div className="pointer-events-none absolute inset-0 prizm-foil opacity-55" />

          {/* Top Row: Team Badge + Pick No */}
          <div className="relative z-10 flex items-center justify-between gap-0.5 sm:gap-1">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 sm:gap-1 rounded-md px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black tracking-tight",
                isTeamA
                  ? "bg-red-500/25 text-red-200 border border-red-400/50"
                  : "bg-blue-500/25 text-blue-200 border border-blue-400/50"
              )}
            >
              <span
                className={cn(
                  "hidden sm:inline-block h-1.5 w-1.5 rounded-full",
                  isTeamA ? "bg-red-400" : "bg-blue-400"
                )}
              />
              {isTeamA ? "红" : "蓝"}#{String(pick.pickOrder).padStart(2, "0")}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-mono text-[9px] sm:text-[10px] font-black",
                theme.badgeText
              )}
            >
              {isMythic && <Crown className="h-2.5 w-2.5 fill-amber-300" />}
              {pick.player.stars}★
            </span>
          </div>

          {/* Center Jersey + Name */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <JerseyBadge
              name={pick.player.name}
              stars={pick.player.stars}
              jerseyNumber={pick.player.jerseyNumber}
              position={pick.player.position}
              avatarUrl={pick.player.avatarUrl}
              team={pick.team}
              size="sm"
              className="mb-0.5 sm:mb-1 h-8 w-8 sm:h-9 sm:w-9"
            />
            <div className="w-full truncate text-[11px] sm:text-xs font-extrabold text-white leading-tight">
              {pick.player.name}
            </div>
            <div className="mt-0.5 hidden sm:flex items-center justify-center gap-1 text-[10px] text-slate-400">
              <span>{pick.player.position}</span>
              <span>·</span>
              <span className="font-mono opacity-75">盒{paddedIndex}</span>
            </div>
          </div>
        </div>
      </motion.button>
    );
  }

  // 未拆开状态：收藏级金属质感盲盒
  const activeBorder =
    canPick && activeTurnTeam === "A"
      ? "border-red-400/60 hover:border-red-300 shadow-[0_0_22px_rgba(239,68,68,0.22)] hover:shadow-[0_0_30px_rgba(239,68,68,0.45)]"
      : canPick && activeTurnTeam === "B"
        ? "border-blue-400/60 hover:border-blue-300 shadow-[0_0_22px_rgba(59,130,246,0.22)] hover:shadow-[0_0_30px_rgba(59,130,246,0.45)]"
        : "border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]";

  return (
    <motion.button
      type="button"
      disabled={!canPick || isPicking}
      whileHover={canPick && !isPicking ? { y: -4, scale: 1.03 } : undefined}
      whileTap={canPick && !isPicking ? { scale: 0.96 } : undefined}
      onClick={() => canPick && !isPicking && onSelect(boxIndex)}
      className={cn(
        "group relative flex h-[98px] sm:h-[126px] w-full flex-col items-center justify-between overflow-hidden rounded-2xl border bg-gradient-to-b from-[#172138] via-[#0E1526] to-[#080C17] p-2 sm:p-2.5 text-center transition-all focus:outline-none",
        activeBorder,
        canPick && !isPicking ? "cursor-pointer" : "cursor-default opacity-90"
      )}
    >
      {/* Metallic foil texture */}
      <div className="pointer-events-none absolute inset-0 prizm-foil" />

      {/* Subtle basketball seam watermark */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute -bottom-5 -right-5 h-20 w-20 text-white/[0.04] transition-transform duration-500 group-hover:rotate-12 group-hover:text-amber-300/[0.08]"
        fill="none"
      >
        <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="4" />
        <path d="M6 50 H94 M50 6 V94" stroke="currentColor" strokeWidth="3.5" />
        <path d="M20 18 C36 36, 36 64, 20 82" stroke="currentColor" strokeWidth="3.5" />
        <path d="M80 18 C64 36, 64 64, 80 82" stroke="currentColor" strokeWidth="3.5" />
      </svg>

      {/* Hover diagonal sheen when interactive */}
      {canPick && !isPicking && (
        <span className="pointer-events-none absolute inset-0 w-1/2 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-[260%]" />
      )}

      {/* Top Tag */}
      <div className="relative z-10 flex w-full items-center justify-between text-[9px] font-bold tracking-[0.16em] text-slate-400">
        <span className="inline-flex items-center gap-0.5 text-amber-300/75">
          <Lock className="h-2.5 w-2.5" />
          ZBA
        </span>
        <span className="font-mono text-slate-500">BOX</span>
      </div>

      {/* Box Index Number */}
      <div className="relative z-10 my-auto">
        <div
          className={cn(
            "font-display text-2xl sm:text-4xl font-black leading-none tracking-tight transition-colors tabular-nums",
            canPick
              ? "bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent group-hover:from-amber-100 group-hover:via-amber-300 group-hover:to-orange-400"
              : "text-slate-200/85"
          )}
        >
          #{paddedIndex}
        </div>
      </div>

      {/* Bottom Action Hint */}
      <div className="relative z-10 w-full">
        {isPicking ? (
          <div className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-amber-300">
            <Sparkles className="h-2.5 w-2.5 animate-spin" />
            拆封中
          </div>
        ) : canPick ? (
          <div
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold transition",
              activeTurnTeam === "A"
                ? "bg-red-500/20 text-red-200 group-hover:bg-red-500 group-hover:text-white"
                : "bg-blue-500/20 text-blue-200 group-hover:bg-blue-500 group-hover:text-white"
            )}
          >
            <span className="sm:hidden">拆盒</span>
            <span className="hidden sm:inline">点击拆盒</span>
          </div>
        ) : (
          <div className="text-[9px] sm:text-[10px] font-medium text-slate-500">封存</div>
        )}
      </div>
    </motion.button>
  );
}
