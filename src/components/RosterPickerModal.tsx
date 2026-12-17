"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Crown,
  Dices,
  ExternalLink,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { cn } from "@/lib/utils";
import {
  RARITY_THEMES,
  REQUIRED_STAR_QUOTA,
  TOTAL_BOX_COUNT,
  type PlayerInput,
  type RosterPlayer,
  type StarTier,
} from "@/types/game";

interface RosterPickerModalProps {
  open: boolean;
  roster: RosterPlayer[];
  loading: boolean;
  onConfirm: (selected20: PlayerInput[]) => void;
  onClose: () => void;
}

export function RosterPickerModal({
  open,
  roster,
  loading,
  onConfirm,
  onClose,
}: RosterPickerModalProps) {
  // Selected map: playerId -> effective star tier for THIS match (allows temporary per-match adjustment without mutating master DB)
  const [selectedMap, setSelectedMap] = useState<Record<string, StarTier>>({});
  const [query, setQuery] = useState("");
  const [starFilter, setStarFilter] = useState<StarTier | "all">("all");
  const [tipMsg, setTipMsg] = useState<string | null>(null);

  const selectedCounts = useMemo(() => {
    const counts: Record<StarTier, number> = { 5: 0, 4: 0, 3: 0, 2: 0 };
    for (const s of Object.values(selectedMap)) {
      counts[s] += 1;
    }
    return counts;
  }, [selectedMap]);

  const totalSelected = Object.keys(selectedMap).length;
  const isReady =
    totalSelected === TOTAL_BOX_COUNT &&
    ([5, 4, 3, 2] as StarTier[]).every(
      (tier) => selectedCounts[tier] === REQUIRED_STAR_QUOTA[tier]
    );

  const filteredRoster = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter((p) => {
      const effectiveStar = selectedMap[p.id] ?? p.stars;
      if (starFilter !== "all" && effectiveStar !== starFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q) ||
        p.jerseyNumber.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q)
      );
    });
  }, [roster, selectedMap, query, starFilter]);

  if (!open) return null;

  const flashTip = (msg: string) => {
    setTipMsg(msg);
    setTimeout(() => setTipMsg(null), 2200);
  };

  const togglePlayer = (player: RosterPlayer) => {
    setSelectedMap((prev) => {
      if (prev[player.id] !== undefined) {
        const next = { ...prev };
        delete next[player.id];
        return next;
      }

      const currentForStar = Object.values(prev).filter((s) => s === player.stars).length;
      if (currentForStar >= REQUIRED_STAR_QUOTA[player.stars]) {
        flashTip(
          `${player.stars}星名额已满（${REQUIRED_STAR_QUOTA[player.stars]}人），可先取消一位或点卡片右下角临时调整星级`
        );
        return prev;
      }

      return { ...prev, [player.id]: player.stars };
    });
  };

  const changeTempStar = (
    e: React.MouseEvent,
    player: RosterPlayer,
    newStar: StarTier
  ) => {
    e.stopPropagation();
    setSelectedMap((prev) => {
      const currentlySelected = prev[player.id] !== undefined;
      const otherValues = Object.entries(prev)
        .filter(([id]) => id !== player.id)
        .map(([, s]) => s);
      const countInTarget = otherValues.filter((s) => s === newStar).length;
      if (countInTarget >= REQUIRED_STAR_QUOTA[newStar]) {
        flashTip(`${newStar}星名额已满（${REQUIRED_STAR_QUOTA[newStar]}人）`);
        return prev;
      }
      if (!currentlySelected && Object.keys(prev).length >= TOTAL_BOX_COUNT) {
        flashTip("已选满 20 人");
        return prev;
      }
      return { ...prev, [player.id]: newStar };
    });
  };

  const handleRandomFill = () => {
    const next: Record<string, StarTier> = { ...selectedMap };
    const tiers: StarTier[] = [5, 4, 3, 2];

    for (const tier of tiers) {
      const currentCount = Object.values(next).filter((s) => s === tier).length;
      const need = REQUIRED_STAR_QUOTA[tier] - currentCount;
      if (need <= 0) continue;

      const candidates = roster.filter((p) => p.stars === tier && next[p.id] === undefined);
      // Fisher-Yates shuffle
      const shuffled = [...candidates];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      for (const picked of shuffled.slice(0, need)) {
        next[picked.id] = tier;
      }
    }

    setSelectedMap(next);
    const filledTotal = Object.keys(next).length;
    if (filledTotal < TOTAL_BOX_COUNT) {
      flashTip(`库内各星级人数不足以自动凑齐 20 人（已自动选中 ${filledTotal} 人），可手动调星或去球员库补充`);
    } else {
      flashTip("已从 ZBA 球员库随机补齐 4-4-8-4 共 20 人！");
    }
  };

  const handleConfirm = () => {
    if (!isReady) return;
    const chosen: PlayerInput[] = roster
      .filter((p) => selectedMap[p.id] !== undefined)
      .map((p) => ({
        name: p.name,
        stars: selectedMap[p.id],
        position: p.position,
        jerseyNumber: p.jerseyNumber,
        avatarUrl: p.avatarUrl,
        bio: p.bio,
      }))
      .sort((a, b) => b.stars - a.stars);

    onConfirm(chosen);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-stage flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-amber-300 sm:h-5 sm:w-5" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-black text-white sm:text-base">
                从 ZBA 球员库勾选 20 人
              </h2>
              <p className="hidden text-xs text-slate-400 sm:block">
                点击球员卡片即可选中；若需本场临时微调星级，直接点卡片底部星级按钮（不改总库原档）
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/roster"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white sm:px-3 sm:text-xs"
            >
              管理库
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white sm:p-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sticky Quota & Toolbar */}
        <div className="border-b border-white/10 bg-slate-950/60 px-4 py-2.5 space-y-2 sm:px-5 sm:py-3 sm:space-y-3">
          {/* 4-4-8-4 Quota Meter */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid grid-cols-4 gap-1.5 tabular-nums sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              {([5, 4, 3, 2] as StarTier[]).map((tier) => {
                const theme = RARITY_THEMES[tier];
                const cur = selectedCounts[tier];
                const req = REQUIRED_STAR_QUOTA[tier];
                const full = cur === req;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() =>
                      setStarFilter((prev) => (prev === tier ? "all" : tier))
                    }
                    className={cn(
                      "inline-flex items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-black transition whitespace-nowrap sm:px-3 sm:text-xs",
                      full
                        ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                        : cn(theme.badgeBg, theme.badgeText),
                      starFilter === tier && "ring-2 ring-white/50"
                    )}
                  >
                    {tier === 5 && <Crown className="hidden h-3 w-3 fill-amber-300 sm:inline" />}
                    <span>{tier}★</span>
                    <span>
                      {cur}/{req}
                    </span>
                    {full && <Check className="hidden h-3 w-3 text-emerald-300 sm:inline" />}
                  </button>
                );
              })}
              <span className="hidden ml-1 text-xs font-bold text-slate-300 sm:inline">
                已选{" "}
                <span className={isReady ? "text-emerald-300" : "text-amber-300"}>
                  {totalSelected}
                </span>
                /20
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="relative flex-1 sm:hidden">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜球友..."
                  className="w-full rounded-xl border border-white/10 bg-slate-900/90 py-1.5 pl-8 pr-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleRandomFill}
                disabled={roster.length === 0}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40 sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>随机补齐</span>
                <span className="hidden sm:inline">4-4-8-4</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedMap({})}
                disabled={totalSelected === 0}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-40 sm:px-3 sm:text-xs"
              >
                <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                清空
              </button>
            </div>
          </div>

          {/* Desktop Search + Tip */}
          <div className={cn("items-center justify-between gap-2", tipMsg ? "flex" : "hidden sm:flex")}>
            <div className="relative hidden flex-1 max-w-sm sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索球友姓名 / 位置 / 球衣号..."
                className="w-full rounded-xl border border-white/10 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            {tipMsg && (
              <span className="text-[11px] font-semibold text-amber-300 sm:text-xs">{tipMsg}</span>
            )}
          </div>
        </div>

        {/* Scrollable Roster List */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              正在读取 ZBA 球员库...
            </div>
          ) : roster.length === 0 ? (
            <div className="py-14 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-slate-500" />
              <p className="text-sm font-bold text-white">ZBA 球员库目前还没有球员</p>
              <p className="mt-1 text-xs text-slate-400">
                先前往「ZBA 球员库管理」录入常打球的球友，之后每次建房就能直接勾选！
              </p>
              <Link
                href="/roster"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
              >
                前往添加 ZBA 球员
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredRoster.map((player) => {
                const selectedStar = selectedMap[player.id];
                const isSelected = selectedStar !== undefined;
                const displayStar = selectedStar ?? player.stars;
                const theme = RARITY_THEMES[displayStar];

                return (
                  <div
                    key={player.id}
                    onClick={() => togglePlayer(player)}
                    className={cn(
                      "group relative cursor-pointer overflow-hidden rounded-2xl border p-3 transition select-none",
                      isSelected
                        ? cn(
                            "bg-gradient-to-b ring-2 ring-emerald-400/90 shadow-[0_0_24px_rgba(52,211,153,0.22)]",
                            theme.cardBorder,
                            theme.cardBg
                          )
                        : "border-white/10 bg-slate-950/65 hover:border-white/25 hover:bg-slate-900/75"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <JerseyBadge
                        name={player.name}
                        stars={displayStar}
                        jerseyNumber={player.jerseyNumber}
                        position={player.position}
                        avatarUrl={player.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-black text-white">
                            {player.name}
                          </span>
                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition",
                              isSelected
                                ? "border-emerald-300 bg-emerald-400 text-slate-950"
                                : "border-white/15 bg-black/40 text-transparent"
                            )}
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span>{player.position}</span>
                          {player.jerseyNumber && (
                            <span className="font-mono">#{player.jerseyNumber}</span>
                          )}
                          {isSelected && selectedStar !== player.stars && (
                            <span className="text-amber-300">
                              (原{player.stars}★)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Per-match temp star adjustment */}
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                      <span className="text-[10px] text-slate-500">本场星级</span>
                      <div className="flex items-center gap-0.5">
                        {([5, 4, 3, 2] as StarTier[]).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={(e) => changeTempStar(e, player, s)}
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-extrabold transition",
                              displayStar === s
                                ? s === 5
                                  ? "bg-amber-400 text-slate-950"
                                  : s === 4
                                    ? "bg-purple-500 text-white"
                                    : s === 3
                                      ? "bg-sky-400 text-slate-950"
                                      : "bg-emerald-400 text-slate-950"
                                : "bg-black/30 text-slate-500 hover:text-slate-200"
                            )}
                          >
                            {s}★
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Confirm */}
        <div className="flex items-center justify-between gap-2.5 border-t border-white/10 bg-slate-950/85 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0 text-xs">
            {isReady ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">已满 20 人 ✓</span>
                <span className="hidden sm:inline">
                  已选满 20 人且符合 4-4-8-4 配额，随时可填入盲盒！
                </span>
              </span>
            ) : (
              <span className="text-slate-400 tabular-nums">
                <span className="sm:hidden">
                  已选 <strong className="text-amber-300">{totalSelected}</strong>/20 人
                </span>
                <span className="hidden sm:inline">
                  请凑齐 4个5★、4个4★、8个3★、4个2★（当前已选 {totalSelected}/20）
                </span>
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-block rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!isReady}
              onClick={handleConfirm}
              className="whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed sm:px-6"
            >
              确认导入 20 人
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
