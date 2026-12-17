"use client";

import React, { useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  Check,
  Copy,
  Crown,
  Download,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { cn, computeTeamStats, formatWeChatReport } from "@/lib/utils";
import {
  RARITY_THEMES,
  type PickPublic,
  type RoomPublic,
  type StarTier,
} from "@/types/game";

interface FinalReportModalProps {
  open: boolean;
  room: RoomPublic;
  picks: PickPublic[];
  isHost: boolean;
  rematching: boolean;
  onRematch: () => void;
  onClose: () => void;
}

export function FinalReportModal({
  open,
  room,
  picks,
  isHost,
  rematching,
  onRematch,
  onClose,
}: FinalReportModalProps) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!open) return null;

  const teamA = computeTeamStats(picks, "A");
  const teamB = computeTeamStats(picks, "B");
  const totalPower = Math.max(1, teamA.totalStars + teamB.totalStars);
  const teamAPct = Math.round((teamA.totalStars / totalPower) * 100);

  const handleCopyText = async () => {
    try {
      const report = formatWeChatReport(room, picks);
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportPoster = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#060911",
      });
      const link = document.createElement("a");
      link.download = `ZBA-Draft-${room.code}-R${room.roundNumber}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("导出海报失败", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-stage flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-2xl"
      >
        {/* Top Actions */}
        <div className="flex flex-col gap-2.5 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="h-4 w-4 shrink-0 text-amber-400 sm:h-5 sm:w-5" />
              <h2 className="truncate text-sm font-black text-white sm:text-base">
                20 盲盒选秀收官 · 终局战报
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white sm:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex whitespace-nowrap items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 sm:gap-1.5 sm:px-3.5 sm:py-2"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "已复制战报" : "复制战报"}
            </button>

            <button
              type="button"
              onClick={handleExportPoster}
              disabled={exporting}
              className="inline-flex whitespace-nowrap items-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-1.5 text-xs font-black text-slate-950 transition hover:brightness-110 disabled:opacity-50 sm:gap-1.5 sm:px-4 sm:py-2"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "生成中..." : "导出海报"}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={onRematch}
                disabled={rematching}
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50 sm:gap-1.5 sm:px-3.5 sm:py-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {rematching ? "重置中..." : "再来一局"}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="hidden rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Poster Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div
            ref={posterRef}
            className="overflow-hidden rounded-3xl border border-amber-400/30 bg-[#070B14] p-5 sm:p-7"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(245,158,11,0.16), transparent 65%), radial-gradient(ellipse 40% 50% at 10% 40%, rgba(239,68,68,0.14), transparent 70%), radial-gradient(ellipse 40% 50% at 90% 40%, rgba(59,130,246,0.14), transparent 70%)",
            }}
          >
            {/* Poster Banner */}
            <div className="text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-[11px] font-black tracking-[0.2em] text-amber-200">
                <Trophy className="h-3.5 w-3.5" />
                ZBA MYSTERY BOX DRAFT · OFFICIAL ROSTER
              </div>
              <h3 className="mt-2.5 text-2xl font-black text-white sm:text-3xl">
                {room.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                房间码 {room.code} · 第 {room.roundNumber} 局 ·{" "}
                {room.draftMode === "snake" ? "蛇形选秀 ABBA" : "标准交替 ABAB"}
              </p>
            </div>

            {/* Star Power Tug-of-War Bar */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-black tabular-nums">
                <span className="text-red-300">
                  {room.teamAName} · 总战力 {teamA.totalStars}★（均 {teamA.avgStars}★）
                </span>
                <span className="text-blue-300">
                  {room.teamBName} · 总战力 {teamB.totalStars}★（均 {teamB.avgStars}★）
                </span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="bg-gradient-to-r from-red-600 to-rose-400 transition-all"
                  style={{ width: `${teamAPct}%` }}
                />
                <div
                  className="bg-gradient-to-r from-sky-400 to-blue-600 transition-all"
                  style={{ width: `${100 - teamAPct}%` }}
                />
              </div>
            </div>

            {/* Two 10-Player Rosters Side by Side */}
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {[
                {
                  team: "A" as const,
                  name: room.teamAName,
                  captain: room.captainAName,
                  stats: teamA,
                  headerGrad: "from-red-600/30 to-transparent border-red-500/35",
                  accentText: "text-red-300",
                },
                {
                  team: "B" as const,
                  name: room.teamBName,
                  captain: room.captainBName,
                  stats: teamB,
                  headerGrad: "from-blue-600/30 to-transparent border-blue-500/35",
                  accentText: "text-blue-300",
                },
              ].map((side) => (
                <div
                  key={side.team}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/65"
                >
                  <div
                    className={cn(
                      "border-b bg-gradient-to-r px-3.5 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:px-4",
                      side.headerGrad
                    )}
                  >
                    <div>
                      <div className="text-base font-black text-white">{side.name}</div>
                      <div className="text-[11px] text-slate-300">
                        队长：{side.captain || "未命名"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums">
                      {([5, 4, 3, 2] as StarTier[]).map((tier) => (
                        <span
                          key={tier}
                          className={cn(
                            "rounded-md border px-1.5 py-0.5",
                            RARITY_THEMES[tier].badgeBg,
                            RARITY_THEMES[tier].badgeText
                          )}
                        >
                          {tier}★×{side.stats.starBreakdown[tier]}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-white/[0.06] px-3 py-1.5">
                    {side.stats.picks.map((pick, idx) => {
                      const theme = RARITY_THEMES[pick.player.stars];
                      return (
                        <div
                          key={pick.id}
                          className="flex items-center gap-2.5 py-2"
                        >
                          <span className="w-4 text-center font-mono text-[11px] font-bold text-slate-500">
                            {idx + 1}
                          </span>
                          <JerseyBadge
                            name={pick.player.name}
                            stars={pick.player.stars}
                            jerseyNumber={pick.player.jerseyNumber}
                            position={pick.player.position}
                            avatarUrl={pick.player.avatarUrl}
                            team={side.team}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-white">
                                {pick.player.name}
                              </span>
                              {pick.player.stars === 5 && (
                                <Crown className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-200" />
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              <span>{pick.player.position}</span>
                              {pick.player.jerseyNumber && (
                                <span className="font-mono">#{pick.player.jerseyNumber}</span>
                              )}
                              <span>· 第{pick.pickOrder}签</span>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "rounded-md border px-2 py-0.5 font-mono text-xs font-black",
                              theme.badgeBg,
                              theme.badgeText
                            )}
                          >
                            {pick.player.stars}★
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
