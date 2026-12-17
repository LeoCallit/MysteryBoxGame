"use client";

import React from "react";
import { Crown, Users, X } from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { cn } from "@/lib/utils";
import {
  RARITY_THEMES,
  type PickPublic,
  type PlayerPublic,
  type StarTier,
} from "@/types/game";

interface PoolPreviewModalProps {
  open: boolean;
  players: PlayerPublic[] | null;
  picks: PickPublic[];
  teamAName: string;
  teamBName: string;
  onClose: () => void;
}

export function PoolPreviewModal({
  open,
  players,
  picks,
  teamAName,
  teamBName,
  onClose,
}: PoolPreviewModalProps) {
  if (!open) return null;

  const pickedByPlayerId = new Map<string, PickPublic>();
  for (const pk of picks) {
    pickedByPlayerId.set(pk.player.id, pk);
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-stage flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-black text-white">
                本期 20 位入盒球员大名单
              </h2>
              <p className="text-xs text-slate-400">
                名单按星级展示，仅标注已拆出归属，未拆盲盒位置完全保密
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {!players ? (
            <div className="py-12 text-center text-sm text-slate-400">
              本房间开启了「全程神秘模式」，20 位球员将在拆盒揭晓后或终局公布。
            </div>
          ) : (
            ([5, 4, 3, 2] as StarTier[]).map((tier) => {
              const tierPlayers = players.filter((p) => p.stars === tier);
              const theme = RARITY_THEMES[tier];
              return (
                <div key={tier}>
                  <div className="mb-2.5 flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-black",
                        theme.badgeBg,
                        theme.badgeText
                      )}
                    >
                      {tier === 5 && <Crown className="h-3 w-3 fill-amber-300" />}
                      {theme.label}（{tierPlayers.length}人）
                    </span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {tierPlayers.map((player) => {
                      const picked = pickedByPlayerId.get(player.id);
                      return (
                        <div
                          key={player.id}
                          className={cn(
                            "flex items-center gap-2.5 rounded-2xl border p-2.5 transition",
                            picked
                              ? "border-white/5 bg-slate-950/60 opacity-55"
                              : cn(theme.cardBorder, "bg-gradient-to-b", theme.cardBg)
                          )}
                        >
                          <JerseyBadge
                            name={player.name}
                            stars={player.stars}
                            jerseyNumber={player.jerseyNumber}
                            position={player.position}
                            avatarUrl={player.avatarUrl}
                            team={picked?.team}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold text-white">
                              {player.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                              <span>{player.position}</span>
                              {player.jerseyNumber && <span>#{player.jerseyNumber}</span>}
                            </div>
                            {picked ? (
                              <span
                                className={cn(
                                  "mt-1 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold",
                                  picked.team === "A"
                                    ? "bg-red-500/25 text-red-200"
                                    : "bg-blue-500/25 text-blue-200"
                                )}
                              >
                                已入 {picked.team === "A" ? teamAName : teamBName}
                              </span>
                            ) : (
                              <span className="mt-1 inline-block text-[9px] font-semibold text-emerald-300/80">
                                仍在盲盒中
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
