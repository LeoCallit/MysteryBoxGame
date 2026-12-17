"use client";

import React from "react";
import { Crown, Flame, Shield } from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { computeTeamStats, cn } from "@/lib/utils";
import { RARITY_THEMES, type PickPublic, type StarTier, type TeamSide } from "@/types/game";

interface TeamRosterPanelProps {
  team: TeamSide;
  teamName: string;
  captainName: string | null;
  picks: PickPublic[];
  isActiveTurn: boolean;
  isMySeat: boolean;
  latestPickId?: string;
  onInspectPick?: (pick: PickPublic) => void;
}

export function TeamRosterPanel({
  team,
  teamName,
  captainName,
  picks,
  isActiveTurn,
  isMySeat,
  latestPickId,
  onInspectPick,
}: TeamRosterPanelProps) {
  const isA = team === "A";
  const stats = computeTeamStats(picks, team);

  return (
    <aside
      className={cn(
        "glass-stage flex flex-col overflow-hidden rounded-3xl transition-all",
        isActiveTurn
          ? isA
            ? "ring-2 ring-red-400/80 shadow-[0_0_32px_rgba(239,68,68,0.28)]"
            : "ring-2 ring-blue-400/80 shadow-[0_0_32px_rgba(59,130,246,0.28)]"
          : "border-white/10"
      )}
    >
      {/* Team Header */}
      <div
        className={cn(
          "relative overflow-hidden border-b border-white/10 p-4",
          isA
            ? "bg-gradient-to-br from-red-600/25 via-red-950/30 to-transparent"
            : "bg-gradient-to-br from-blue-600/25 via-blue-950/30 to-transparent"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  isA ? "bg-red-500 shadow-[0_0_8px_#ef4444]" : "bg-blue-500 shadow-[0_0_8px_#3b82f6]"
                )}
              />
              <h2 className="truncate text-base font-black text-white">{teamName}</h2>
              {isMySeat && (
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                  你
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-xs text-slate-300">
              队长：{captainName || "等待入座..."}
            </p>
          </div>

          <div className="text-right tabular-nums">
            <div className="font-display text-2xl font-black leading-none text-white">
              {stats.count}
              <span className="text-xs font-semibold text-slate-400">/10</span>
            </div>
            <div className="mt-1 text-[11px] font-bold text-amber-300">
              总战力 {stats.totalStars}★
            </div>
          </div>
        </div>

        {/* Turn Active Indicator */}
        {isActiveTurn && (
          <div
            className={cn(
              "mt-3 flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-black tracking-wide animate-pulse",
              isA
                ? "bg-red-500/25 text-red-100 border border-red-400/50"
                : "bg-blue-500/25 text-blue-100 border border-blue-400/50"
            )}
          >
            <Flame className="h-3.5 w-3.5" />
            正在挑选盲盒...
          </div>
        )}

        {/* Mini Star Breakdown */}
        <div className="mt-3 grid grid-cols-4 gap-1 text-center tabular-nums">
          {([5, 4, 3, 2] as StarTier[]).map((tier) => (
            <div
              key={tier}
              className="rounded-lg border border-white/10 bg-black/30 py-1 text-[10px]"
            >
              <span className={RARITY_THEMES[tier].badgeText}>{tier}★</span>
              <span className="ml-0.5 font-bold text-white">
                {stats.starBreakdown[tier]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Drafted Roster List */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3 max-h-[540px]">
        {stats.picks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-slate-500">
            <Shield className="mb-2 h-8 w-8 opacity-30" />
            <span>暂无球员入队</span>
            <span className="mt-0.5 text-[11px] opacity-75">拆开盲盒后将按星级排列</span>
          </div>
        ) : (
          stats.picks.map((pick) => {
            const theme = RARITY_THEMES[pick.player.stars];
            const isNewest = pick.id === latestPickId;
            return (
              <button
                key={pick.id}
                type="button"
                onClick={() => onInspectPick?.(pick)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-2xl border bg-gradient-to-r p-2 text-left transition hover:brightness-110",
                  theme.cardBorder,
                  theme.cardBg,
                  isNewest && "ring-2 ring-amber-300/80"
                )}
              >
                <JerseyBadge
                  name={pick.player.name}
                  stars={pick.player.stars}
                  jerseyNumber={pick.player.jerseyNumber}
                  position={pick.player.position}
                  avatarUrl={pick.player.avatarUrl}
                  team={team}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-xs font-extrabold text-white">
                      {pick.player.name}
                    </span>
                    {pick.player.stars === 5 && (
                      <Crown className="h-3 w-3 shrink-0 fill-amber-300 text-amber-200" />
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span>{pick.player.position}</span>
                    <span>·</span>
                    <span className="font-mono">#{pick.pickOrder}签</span>
                  </div>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-black",
                    theme.badgeBg,
                    theme.badgeText
                  )}
                >
                  {pick.player.stars}★
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
