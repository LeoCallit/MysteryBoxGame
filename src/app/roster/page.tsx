"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Crown,
  Database,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { parseBatchPlayersText, PRESET_PLAYERS, ZBA_CLUB_PRESET } from "@/lib/presets";
import { cn } from "@/lib/utils";
import {
  RARITY_THEMES,
  REQUIRED_STAR_QUOTA,
  type PlayerInput,
  type RosterPlayer,
  type StarTier,
} from "@/types/game";

const POSITIONS = ["PG", "SG", "SF", "PF", "C", "全能"];

const EMPTY_FORM: PlayerInput = {
  name: "",
  stars: 3,
  position: "PG",
  jerseyNumber: "",
  avatarUrl: "",
  bio: "",
};

export default function RosterManagementPage() {
  const [players, setPlayers] = useState<RosterPlayer[]>([]);
  const [mode, setMode] = useState<"supabase" | "local" | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filters
  const [query, setQuery] = useState("");
  const [starFilter, setStarFilter] = useState<StarTier | "all">("all");

  // Add / Edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlayerInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Batch paste modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [importing, setImporting] = useState(false);

  // Two-step delete confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchRoster = useCallback(async () => {
    try {
      const res = await fetch("/api/roster", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载球员库失败");
      setPlayers(data.players || []);
      setMode(data.mode || null);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "加载球员库失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const counts = useMemo(() => {
    const map: Record<StarTier, number> = { 5: 0, 4: 0, 3: 0, 2: 0 };
    for (const p of players) {
      map[p.stars] += 1;
    }
    return map;
  }, [players]);

  const readyToDraft = useMemo(() => {
    return ([5, 4, 3, 2] as StarTier[]).every(
      (tier) => counts[tier] >= REQUIRED_STAR_QUOTA[tier]
    );
  }, [counts]);

  const filteredPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter((p) => {
      if (starFilter !== "all" && p.stars !== starFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q) ||
        p.jerseyNumber.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q)
      );
    });
  }, [players, query, starFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setEditorOpen(true);
  };

  const openEditModal = (p: RosterPlayer) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      stars: p.stars,
      position: p.position,
      jerseyNumber: p.jerseyNumber,
      avatarUrl: p.avatarUrl,
      bio: p.bio,
    });
    setEditorOpen(true);
  };

  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const url = editingId ? `/api/roster/${editingId}` : "/api/roster";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      setEditorOpen(false);
      await fetchRoster();
      showToast(editingId ? `已更新「${form.name.trim()}」` : `已入库「${form.name.trim()}」`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStarChange = async (player: RosterPlayer, stars: StarTier) => {
    if (player.stars === stars) return;
    // Optimistic update
    setPlayers((prev) =>
      prev.map((p) => (p.id === player.id ? { ...p, stars } : p))
    );
    try {
      const res = await fetch(`/api/roster/${player.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...player, stars }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "更新星级失败");
      }
      showToast(`${player.name} 已调整为 ${stars}★`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "更新星级失败");
      await fetchRoster();
    }
  };

  const handleDeletePlayer = async (player: RosterPlayer) => {
    if (confirmDeleteId !== player.id) {
      setConfirmDeleteId(player.id);
      setTimeout(() => {
        setConfirmDeleteId((cur) => (cur === player.id ? null : cur));
      }, 3500);
      return;
    }

    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/roster/${player.id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "删除失败");
      }
      setPlayers((prev) => prev.filter((p) => p.id !== player.id));
      showToast(`已从球员库移除「${player.name}」`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "删除失败");
    }
  };

  const handleBulkImport = async (items: PlayerInput[], label: string) => {
    setImporting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/roster/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: items, dedupeByName: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "批量导入失败");
      setBatchOpen(false);
      setBatchText("");
      await fetchRoster();
      showToast(
        `${label}：新增 ${data.inserted} 人，更新 ${data.updated} 人（当前总库 ${data.total} 人）`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "批量导入失败");
    } finally {
      setImporting(false);
    }
  };

  const handleBatchTextSubmit = () => {
    const parsed = parseBatchPlayersText(batchText);
    if (parsed.length === 0) {
      setErrorMsg("未解析到有效球员，请按「姓名,星级,位置,球衣号,简介」格式每行一人输入");
      return;
    }
    handleBulkImport(parsed, "批量导入完成");
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050811]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-3 sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:h-9 sm:w-9"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-black tracking-wide text-white sm:text-lg">
                  ZBA 球员库
                </h1>
                {mode && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    <Database className="h-3 w-3 text-emerald-400" />
                    {mode === "supabase" ? "云端持久化" : "本地持久化"}
                  </span>
                )}
              </div>
              <p className="hidden text-xs text-slate-400 sm:block">
                统一维护所有 ZBA 球友档案与星级，每次开局直接从中勾选 20 人即可封箱
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:gap-1.5 sm:px-3.5 sm:py-2"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>新增</span>
              <span className="hidden sm:inline">球员</span>
            </button>
            <Link
              href="/create?pick=1"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-xs font-black text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110 sm:gap-1.5 sm:px-4 sm:py-2"
            >
              <span>选 20 人开局</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toastMsg && (
        <div className="fixed right-5 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/90 px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toastMsg}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-8">
        {errorMsg && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-red-300 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Inventory Overview Cards (Compact 2-col on mobile so players show above the fold) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
          <div className="glass-stage col-span-2 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 lg:col-span-1 lg:flex-col lg:items-stretch lg:p-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Users className="h-3.5 w-3.5 text-amber-300" />
                <span>总库人数</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-black text-white tabular-nums sm:text-3xl">
                  {players.length}
                </span>
                <span className="text-xs text-slate-400">位球友</span>
              </div>
            </div>
            <div className="text-right text-[11px] lg:mt-2 lg:text-left">
              {readyToDraft ? (
                <span className="inline-block rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300 lg:border-0 lg:bg-transparent lg:p-0">
                  ✓ 满足 4-4-8-4 开局
                </span>
              ) : (
                <span className="text-amber-300/90">
                  各星级达标即可开局
                </span>
              )}
            </div>
          </div>

          {([5, 4, 3, 2] as StarTier[]).map((tier) => {
            const theme = RARITY_THEMES[tier];
            const count = counts[tier];
            const minNeed = REQUIRED_STAR_QUOTA[tier];
            const enough = count >= minNeed;
            return (
              <button
                key={tier}
                type="button"
                onClick={() =>
                  setStarFilter((cur) => (cur === tier ? "all" : tier))
                }
                className={cn(
                  "rounded-2xl border bg-gradient-to-b p-3 text-left transition hover:-translate-y-0.5 sm:p-4",
                  theme.cardBorder,
                  theme.cardBg,
                  starFilter === tier && "ring-2 ring-white/50"
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-black whitespace-nowrap",
                      theme.badgeText
                    )}
                  >
                    {tier === 5 && <Crown className="h-3 w-3 fill-amber-300 sm:h-3.5 sm:w-3.5" />}
                    {theme.shortLabel}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      enough
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    )}
                  >
                    {enough ? "充足" : `差${minNeed - count}`}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1 tabular-nums sm:mt-2">
                  <span className="font-display text-2xl font-black text-white sm:text-3xl">
                    {count}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    / 需{minNeed}人
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Search & Action Toolbar */}
        <section className="mt-6 glass-stage rounded-3xl p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索姓名、位置、球衣号或标签..."
                  className="w-full rounded-xl border border-white/10 bg-slate-950/75 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div className="flex w-full items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:w-auto sm:flex-wrap sm:pb-0">
                <button
                  type="button"
                  onClick={() => setStarFilter("all")}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition",
                    starFilter === "all"
                      ? "border-white/40 bg-white/15 text-white"
                      : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                  )}
                >
                  全部 ({players.length})
                </button>
                {([5, 4, 3, 2] as StarTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setStarFilter(tier)}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-bold transition tabular-nums",
                      starFilter === tier
                        ? cn(RARITY_THEMES[tier].badgeBg, RARITY_THEMES[tier].badgeText)
                        : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                    )}
                  >
                    {tier}★ ({counts[tier]})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBatchOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-amber-300" />
                批量粘贴导入
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => handleBulkImport(ZBA_CLUB_PRESET, "已载入 ZBA 示例球友池")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                导入 ZBA 示例 20 人
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => handleBulkImport(PRESET_PLAYERS, "已载入 NBA 球星示例池")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/20 disabled:opacity-50"
              >
                <Crown className="h-3.5 w-3.5" />
                导入 NBA 示例 20 人
              </button>
            </div>
          </div>

          {/* Roster Grid */}
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-400">
              正在加载 ZBA 球员库...
            </div>
          ) : players.length === 0 ? (
            <div className="my-10 rounded-3xl border border-dashed border-white/15 bg-slate-950/50 px-6 py-14 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-amber-300/70" />
              <h2 className="text-lg font-black text-white">你的 ZBA 球员库还是空的</h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                把常打球的 20~60 位 ZBA 球友一次性录入这里，以后每周约战只需在建房页勾选当期出战的 20 人，再也不用重复整理名单！
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setBatchOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  <ClipboardPaste className="h-4 w-4" />
                  批量粘贴 ZBA 球友名单
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10"
                >
                  <Plus className="h-4 w-4" />
                  逐个新增球员
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleBulkImport(ZBA_CLUB_PRESET, "已初始化 ZBA 示例球友库")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  <Sparkles className="h-4 w-4" />
                  先用 20 位示例球友体验
                </button>
              </div>
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              没有匹配「{query}」的球员，换个关键词试试
            </div>
          ) : (
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredPlayers.map((player) => {
                const theme = RARITY_THEMES[player.stars];
                const isConfirmingDelete = confirmDeleteId === player.id;
                return (
                  <div
                    key={player.id}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border bg-gradient-to-b p-3.5 transition hover:-translate-y-0.5",
                      theme.cardBorder,
                      theme.cardBg
                    )}
                  >
                    <div className="pointer-events-none absolute inset-0 prizm-foil opacity-45" />

                    <div className="relative z-10 flex items-start gap-3">
                      <JerseyBadge
                        name={player.name}
                        stars={player.stars}
                        jerseyNumber={player.jerseyNumber}
                        position={player.position}
                        avatarUrl={player.avatarUrl}
                        size="md"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <h3 className="truncate text-sm font-black text-white">
                                {player.name}
                              </h3>
                              {player.stars === 5 && (
                                <Crown className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-200" />
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                              <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-slate-200">
                                {player.position}
                              </span>
                              {player.jerseyNumber && (
                                <span className="font-mono">#{player.jerseyNumber}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(player)}
                              title="编辑球员"
                              className="rounded-lg border border-white/10 bg-black/35 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlayer(player)}
                              title={isConfirmingDelete ? "再次点击确认删除" : "删除球员"}
                              className={cn(
                                "rounded-lg border p-1.5 transition text-[10px] font-bold",
                                isConfirmingDelete
                                  ? "border-red-400 bg-red-500 text-white px-2"
                                  : "border-white/10 bg-black/35 text-slate-400 hover:border-red-400/50 hover:text-red-300"
                              )}
                            >
                              {isConfirmingDelete ? "确认删?" : <Trash2 className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>

                        {player.bio && (
                          <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-300/85">
                            {player.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Quick Star Tier Switcher */}
                    <div className="relative z-10 mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                      <span className="text-[10px] font-semibold text-slate-400">
                        默认星级
                      </span>
                      <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-black/40 p-0.5">
                        {([5, 4, 3, 2] as StarTier[]).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleQuickStarChange(player, s)}
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-extrabold transition",
                              player.stars === s
                                ? s === 5
                                  ? "bg-amber-400 text-slate-950"
                                  : s === 4
                                    ? "bg-purple-500 text-white"
                                    : s === 3
                                      ? "bg-sky-400 text-slate-950"
                                      : "bg-emerald-400 text-slate-950"
                                : "text-slate-500 hover:text-slate-200"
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
        </section>
      </main>

      {/* Add / Edit Player Modal */}
      {editorOpen && (
        <div
          onClick={() => setEditorOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSavePlayer}
            className="glass-stage w-full max-w-lg rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white">
                {editingId ? "编辑 ZBA 球员档案" : "新增 ZBA 球员入库"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Badge Preview */}
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
              <JerseyBadge
                name={form.name || "ZBA"}
                stars={form.stars}
                jerseyNumber={form.jerseyNumber}
                position={form.position}
                avatarUrl={form.avatarUrl}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <div className="text-base font-black text-white truncate">
                  {form.name || "球员姓名预览"}
                </div>
                <div className="mt-1 text-xs font-bold text-amber-300">
                  {RARITY_THEMES[form.stars].label}
                </div>
                <div className="mt-1 text-xs text-slate-400 truncate">
                  {form.bio || "开盲盒时展示的球探标签 / 梗评语"}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    球员姓名 *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="如：阿峰 / Leo"
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    球衣号
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={form.jerseyNumber}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jerseyNumber: e.target.value.replace(/[^0-9A-Za-z]/g, ""),
                      })
                    }
                    placeholder="30"
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-amber-400/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    默认星级
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([5, 4, 3, 2] as StarTier[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setForm({ ...form, stars: s })}
                        className={cn(
                          "rounded-xl border py-2 text-xs font-black transition",
                          form.stars === s
                            ? cn(RARITY_THEMES[s].badgeBg, RARITY_THEMES[s].badgeText)
                            : "border-white/10 bg-slate-950 text-slate-400 hover:text-white"
                        )}
                      >
                        {s}★
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">
                    场上位置
                  </label>
                  <select
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos} className="bg-slate-900">
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  球探标签 / 球场梗评语（选填）
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="例如：ZBA 控场核心，关键三分从不手软"
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  头像图片 URL（选填，留空自动渲染球衣徽章）
                </label>
                <input
                  type="url"
                  maxLength={400}
                  value={form.avatarUrl}
                  onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving || !form.name.trim()}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-2 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-40"
              >
                {saving ? "保存中..." : editingId ? "保存修改" : "确认入库"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Batch Import Modal */}
      {batchOpen && (
        <div
          onClick={() => setBatchOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-stage w-full max-w-2xl rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-white">批量导入球员到 ZBA 总库</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  每行一人，逗号分隔：<code className="text-amber-300">姓名,星级(2-5),位置,球衣号,简介</code>（同名球友会自动更新，不会重复）
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={12}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={`阿峰,5,PG,3,ZBA 控场核心，超远三分\n大壮,5,C,34,篮下推土机\nLeo,4,SG,11,冷血底角射手\n小宇,3,PG,0,球风稳健`}
              className="mt-4 w-full rounded-2xl border border-white/15 bg-slate-950/90 p-3.5 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none"
            />

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                取消
              </button>
              <button
                type="button"
                disabled={importing || !batchText.trim()}
                onClick={handleBatchTextSubmit}
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-40"
              >
                {importing ? "正在入库..." : "解析并存入球员库"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
