"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardPaste,
  Crown,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Rocket,
  Save,
  Settings2,
  Shuffle,
  Sparkles,
  Timer,
  Upload,
  Users,
  X,
} from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { RosterPickerModal } from "@/components/RosterPickerModal";
import {
  parseBatchPlayersText,
  PRESET_PLAYERS,
  serializePlayersToBatchText,
  ZBA_CLUB_PRESET,
} from "@/lib/presets";
import { cn, saveRoomTokens } from "@/lib/utils";
import {
  RARITY_THEMES,
  REQUIRED_STAR_QUOTA,
  validatePlayerPool,
  type DraftMode,
  type PlayerInput,
  type RosterPlayer,
  type StarTier,
} from "@/types/game";

const POSITIONS = ["PG", "SG", "SF", "PF", "C", "全能"];

export default function CreateRoomPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("ZBA 篮球盲盒选秀夜");
  const [teamAName, setTeamAName] = useState("炽焰红队");
  const [teamBName, setTeamBName] = useState("雷霆蓝队");
  const [draftMode, setDraftMode] = useState<DraftMode>("alternate");
  const [turnSeconds, setTurnSeconds] = useState<number>(0);
  const [showPoolPreview, setShowPoolPreview] = useState<boolean>(true);
  const [joinPasscode, setJoinPasscode] = useState<string>("");

  const [players, setPlayers] = useState<PlayerInput[]>(() =>
    PRESET_PLAYERS.map((p) => ({ ...p }))
  );
  const [starFilter, setStarFilter] = useState<StarTier | "all">("all");
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Master ZBA Roster Library state
  const [rosterPlayers, setRosterPlayers] = useState<RosterPlayer[]>([]);
  const [rosterLoading, setRosterLoading] = useState(true);
  const [rosterPickerOpen, setRosterPickerOpen] = useState(false);
  const [savingToRoster, setSavingToRoster] = useState(false);

  const loadMasterRoster = async () => {
    setRosterLoading(true);
    try {
      const res = await fetch("/api/roster", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRosterPlayers(data.players || []);
      }
    } catch {
      // ignore fetch error
    } finally {
      setRosterLoading(false);
    }
  };

  useEffect(() => {
    loadMasterRoster();
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("pick") === "1"
    ) {
      setRosterPickerOpen(true);
    }
  }, []);

  const handleSavePoolToMasterRoster = async () => {
    setSavingToRoster(true);
    setErrorMsg(null);
    try {
      const validItems = players.filter((p) => p.name.trim().length > 0);
      if (validItems.length === 0) {
        throw new Error("当前名单为空，无法入库");
      }
      const res = await fetch("/api/roster/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: validItems, dedupeByName: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存到球员库失败");
      await loadMasterRoster();
      showToast(
        `已同步至 ZBA 球员库（新增 ${data.inserted} 人，更新 ${data.updated} 人，总库 ${data.total} 人）`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "保存到球员库失败");
    } finally {
      setSavingToRoster(false);
    }
  };

  const validation = useMemo(() => validatePlayerPool(players), [players]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const updatePlayer = (index: number, patch: Partial<PlayerInput>) => {
    setPlayers((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p))
    );
  };

  const handleLoadPreset = (preset: PlayerInput[], label: string) => {
    setPlayers(preset.map((p) => ({ ...p })));
    showToast(`已载入「${label}」20人标准池`);
  };

  const handleOpenBatchModal = () => {
    setBatchText(serializePlayersToBatchText(players));
    setBatchModalOpen(true);
  };

  const handleApplyBatchText = () => {
    const parsed = parseBatchPlayersText(batchText);
    if (parsed.length === 0) {
      setErrorMsg("未解析到有效球员数据，请按「姓名,星级,位置,球衣号,简介」格式输入");
      return;
    }
    setPlayers(parsed);
    setBatchModalOpen(false);
    setErrorMsg(null);
    showToast(`已导入 ${parsed.length} 名球员`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(players, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zba-players-20.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出 20 人 JSON 模板");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("JSON 顶层必须是数组");
        const mapped: PlayerInput[] = parsed.map((item) => ({
          name: String(item.name || ""),
          stars: (Number(item.stars) === 5 ||
          Number(item.stars) === 4 ||
          Number(item.stars) === 3 ||
          Number(item.stars) === 2
            ? Number(item.stars)
            : 3) as StarTier,
          position: String(item.position || "全能"),
          jerseyNumber: String(item.jerseyNumber || ""),
          avatarUrl: String(item.avatarUrl || ""),
          bio: String(item.bio || ""),
        }));
        setPlayers(mapped);
        showToast(`已从 JSON 导入 ${mapped.length} 名球员`);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? `JSON 导入失败: ${err.message}` : "JSON 解析失败"
        );
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleAutoFixCountTo20 = () => {
    // 补齐或截断到20人并按 4-4-8-4 补全星级
    const desired: StarTier[] = [
      5, 5, 5, 5,
      4, 4, 4, 4,
      3, 3, 3, 3, 3, 3, 3, 3,
      2, 2, 2, 2,
    ];
    const next: PlayerInput[] = desired.map((star, idx) => {
      const existing = players[idx];
      if (existing) {
        return { ...existing, stars: star };
      }
      return {
        name: `神秘球员 ${idx + 1}`,
        stars: star,
        position: POSITIONS[idx % 5],
        jerseyNumber: String(idx + 1),
        avatarUrl: "",
        bio: "",
      };
    });
    setPlayers(next);
    showToast("已按 4-4-8-4 规则自动校准星级配额");
  };

  const handleCreateRoom = async () => {
    if (!validation.valid) {
      setErrorMsg(validation.errors[0] || "请先修正 20 人星级配比");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          teamAName,
          teamBName,
          draftMode,
          turnSeconds,
          showPoolPreview,
          joinPasscode,
          players,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "创建房间失败");
      }

      saveRoomTokens(data.room.code, { hostToken: data.hostToken });
      router.push(`/room/${data.room.code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "创建房间失败");
      setSubmitting(false);
    }
  };

  const visibleEntries = players
    .map((player, index) => ({ player, index }))
    .filter((item) => starFilter === "all" || item.player.stars === starFilter);

  return (
    <div className="min-h-screen pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050811]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3.5 py-3 sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:h-9 sm:w-9"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black tracking-wide text-white sm:text-lg">
                配置 20 盲盒 & 约战规则
              </h1>
              <p className="hidden text-xs text-slate-400 sm:block">
                封箱后将在服务端随机打乱入盒，任何客户端无法提前透视
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/roster"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white sm:px-3.5 sm:py-2"
            >
              <Database className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">ZBA 球员库</span>
              <span className="sm:hidden">球员库</span>
              <span>({rosterPlayers.length})</span>
            </Link>
            <button
              type="button"
              onClick={handleCreateRoom}
              disabled={submitting || !validation.valid}
              className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Rocket className="h-4 w-4" />
              {submitting ? "正在封箱建房..." : "封箱创建房间"}
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toastMsg && (
        <div className="fixed right-5 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/90 px-4 py-2.5 text-sm font-semibold text-emerald-200 shadow-2xl backdrop-blur-md">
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

        {/* Section 1: Match Rules */}
        <section className="glass-stage rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-amber-300">
            <Settings2 className="h-4 w-4" />
            <span>第一步：设定约战房间与选秀赛制</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Title */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                房间名称
              </label>
              <input
                type="text"
                maxLength={40}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：ZBA 第8周周末巅峰局"
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none"
              />
            </div>

            {/* Team A */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-300">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                红队队名
              </label>
              <input
                type="text"
                maxLength={16}
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value)}
                className="w-full rounded-xl border border-red-500/25 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-red-400/70 focus:outline-none"
              />
            </div>

            {/* Team B */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                蓝队队名
              </label>
              <input
                type="text"
                maxLength={16}
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                className="w-full rounded-xl border border-blue-500/25 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-blue-400/70 focus:outline-none"
              />
            </div>

            {/* Draft Mode */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Shuffle className="h-3.5 w-3.5" />
                轮流拆盒赛制
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraftMode("alternate")}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-bold transition",
                    draftMode === "alternate"
                      ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                      : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                  )}
                >
                  标准交替 ABAB
                </button>
                <button
                  type="button"
                  onClick={() => setDraftMode("snake")}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-bold transition",
                    draftMode === "snake"
                      ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                      : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                  )}
                >
                  蛇形选秀 ABBA
                </button>
              </div>
            </div>

            {/* Turn Timer */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Timer className="h-3.5 w-3.5" />
                每手思考倒计时
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "不限时", value: 0 },
                  { label: "30 秒", value: 30 },
                  { label: "60 秒", value: 60 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTurnSeconds(opt.value)}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-xs font-bold transition",
                      turnSeconds === opt.value
                        ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                        : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Passcode & Pool preview */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-400">
                  <KeyRound className="h-3.5 w-3.5" />
                  队长口令（选填）
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={joinPasscode}
                  onChange={(e) => setJoinPasscode(e.target.value)}
                  placeholder="防路人误占"
                  className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                  公布 20 人总池
                </label>
                <button
                  type="button"
                  onClick={() => setShowPoolPreview((v) => !v)}
                  className={cn(
                    "flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                    showPoolPreview
                      ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                      : "border-white/10 bg-slate-950/50 text-slate-400"
                  )}
                >
                  {showPoolPreview ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> 允许预览
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> 全程神秘
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 20 Players Pool Editor */}
        <section className="mt-6 glass-stage rounded-3xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                <Users className="h-4 w-4" />
                <span>第二步：定制 20 位入盒球员（4个5星 · 4个4星 · 8个3星 · 4个2星）</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                可直接修改下方卡片，或点击「批量文本导入」从微信群名单一键粘贴。
              </p>
            </div>

            {/* Quick preset / import actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  loadMasterRoster();
                  setRosterPickerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-1.5 text-xs font-black text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.35)] transition hover:brightness-110"
              >
                <Database className="h-3.5 w-3.5" />
                从 ZBA 球员库选 20 人 ({rosterPlayers.length})
              </button>
              <button
                type="button"
                disabled={savingToRoster}
                onClick={handleSavePoolToMasterRoster}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingToRoster ? "同步中..." : "存回球员库"}
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset(PRESET_PLAYERS, "NBA 巨星示例")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                NBA 球星池
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset(ZBA_CLUB_PRESET, "ZBA 球友示例")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
              >
                <Users className="h-3.5 w-3.5" />
                ZBA 球友池
              </button>
              <button
                type="button"
                onClick={handleOpenBatchModal}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                批量粘贴导入
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
                title="导出 JSON 模板"
              >
                <Download className="h-3.5 w-3.5" />
                导出
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
                title="导入 JSON 模板"
              >
                <Upload className="h-3.5 w-3.5" />
                导入
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>
          </div>

          {/* 4-4-8-4 Quota Validation Bar + Star Filters */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStarFilter("all")}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold transition tabular-nums",
                  starFilter === "all"
                    ? "border-white/40 bg-white/15 text-white"
                    : "border-white/10 bg-slate-950/50 text-slate-400 hover:text-white"
                )}
              >
                全部 ({players.length}/20)
              </button>
              {([5, 4, 3, 2] as StarTier[]).map((tier) => {
                const count = validation.counts[tier];
                const required = REQUIRED_STAR_QUOTA[tier];
                const ok = count === required;
                const theme = RARITY_THEMES[tier];
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setStarFilter(tier)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition tabular-nums",
                      starFilter === tier
                        ? cn(theme.badgeBg, theme.badgeText, "ring-1 ring-white/30")
                        : ok
                          ? "border-white/10 bg-slate-950/60 text-slate-200 hover:border-white/25"
                          : "border-red-500/60 bg-red-950/50 text-red-200"
                    )}
                  >
                    {tier === 5 && <Crown className="h-3 w-3 text-amber-300" />}
                    <span>{tier}星</span>
                    <span className={ok ? "text-emerald-300" : "text-red-300"}>
                      {count}/{required}
                    </span>
                  </button>
                );
              })}
            </div>

            {!validation.valid && (
              <button
                type="button"
                onClick={handleAutoFixCountTo20}
                className="inline-flex items-center gap-1.5 self-start rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键校准 4-4-8-4 配额
              </button>
            )}
          </div>

          {/* Player Cards Grid */}
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {visibleEntries.map(({ player, index }) => {
              const theme = RARITY_THEMES[player.stars];
              return (
                <div
                  key={index}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border bg-gradient-to-b p-3.5 transition",
                    theme.cardBorder,
                    theme.cardBg
                  )}
                >
                  <div className="flex items-start gap-3">
                    <JerseyBadge
                      name={player.name || `#${index + 1}`}
                      stars={player.stars}
                      jerseyNumber={player.jerseyNumber}
                      position={player.position}
                      avatarUrl={player.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold text-slate-400">
                          NO.{String(index + 1).padStart(2, "0")}
                        </span>
                        {/* Star Selector */}
                        <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-black/40 p-0.5">
                          {([5, 4, 3, 2] as StarTier[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => updatePlayer(index, { stars: s })}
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

                      <input
                        type="text"
                        maxLength={24}
                        value={player.name}
                        onChange={(e) => updatePlayer(index, { name: e.target.value })}
                        placeholder="球员姓名"
                        className="w-full rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5 text-sm font-bold text-white placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Position + Jersey + Bio */}
                  <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                    <select
                      value={player.position}
                      onChange={(e) => updatePlayer(index, { position: e.target.value })}
                      className="col-span-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-xs font-semibold text-slate-200 focus:border-amber-400/50 focus:outline-none"
                    >
                      {POSITIONS.map((pos) => (
                        <option key={pos} value={pos} className="bg-slate-900">
                          {pos}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      maxLength={3}
                      value={player.jerseyNumber}
                      onChange={(e) =>
                        updatePlayer(index, {
                          jerseyNumber: e.target.value.replace(/[^0-9A-Za-z]/g, ""),
                        })
                      }
                      placeholder="#号码"
                      className="col-span-3 rounded-lg border border-white/10 bg-black/40 px-2 py-1 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-amber-400/50 focus:outline-none"
                    />
                  </div>

                  <input
                    type="text"
                    maxLength={60}
                    value={player.bio}
                    onChange={(e) => updatePlayer(index, { bio: e.target.value })}
                    placeholder="球探标签/梗评语（选填，开盒时展示）"
                    className="mt-1.5 w-full rounded-lg border border-white/5 bg-black/30 px-2.5 py-1 text-[11px] text-slate-300 placeholder:text-slate-600 focus:border-white/25 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Bottom Sticky Launch Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#050811]/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3.5 py-2.5 sm:px-8 sm:py-3">
          <div className="min-w-0 text-xs sm:text-sm">
            {validation.valid ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">20人配额已校验通过</span>
                <span className="hidden sm:inline">
                  20 人盲盒池已校验通过（5★×4 · 4★×4 · 3★×8 · 2★×4）
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300 truncate max-w-[200px] sm:max-w-none">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="truncate">{validation.errors[0]}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCreateRoom}
            disabled={submitting || !validation.valid}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2 text-xs font-black text-slate-950 shadow-[0_0_28px_rgba(245,158,11,0.4)] transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed sm:gap-2 sm:px-6 sm:py-2.5 sm:text-sm"
          >
            <Rocket className="h-4 w-4" />
            {submitting ? "封箱中..." : "封箱创建房间"}
          </button>
        </div>
      </div>

      {/* Master ZBA Roster Picker Modal */}
      <RosterPickerModal
        open={rosterPickerOpen}
        roster={rosterPlayers}
        loading={rosterLoading}
        onConfirm={(chosen20) => {
          setPlayers(chosen20);
          setRosterPickerOpen(false);
          showToast("已从 ZBA 球员库填入本场 20 人盲盒名单！");
        }}
        onClose={() => setRosterPickerOpen(false)}
      />

      {/* Batch Import Modal */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-stage w-full max-w-2xl rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-white">批量文本导入 20 位球员</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  每行一人，逗号分隔：<code className="text-amber-300">姓名,星级(2-5),位置,球衣号,球探简介</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="rounded-xl border border-white/10 p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={13}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              className="mt-4 w-full rounded-2xl border border-white/15 bg-slate-950/90 p-3.5 font-mono text-xs leading-relaxed text-slate-100 focus:border-amber-400/60 focus:outline-none"
            />

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleApplyBatchText}
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
              >
                解析并覆盖名单
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
