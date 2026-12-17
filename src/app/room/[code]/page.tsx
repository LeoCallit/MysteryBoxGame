"use client";

import React, { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  Flame,
  KeyRound,
  MonitorPlay,
  Radio,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CoinFlipOverlay } from "@/components/CoinFlipOverlay";
import { FinalReportModal } from "@/components/FinalReportModal";
import { MysteryBoxCard } from "@/components/MysteryBoxCard";
import { PoolPreviewModal } from "@/components/PoolPreviewModal";
import { RemainingStarCounter } from "@/components/RarityPill";
import { RevealModal } from "@/components/RevealModal";
import { SpectatorBar } from "@/components/SpectatorBar";
import { TeamRosterPanel } from "@/components/TeamRosterPanel";
import { soundEngine } from "@/lib/sound";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import {
  cn,
  computeTeamStats,
  loadRoomTokens,
  saveRoomTokens,
  type StoredRoomTokens,
} from "@/lib/utils";
import {
  TOTAL_BOX_COUNT,
  type LiveReaction,
  type PickPublic,
  type RoomStatePayload,
  type TeamSide,
} from "@/types/game";

export default function RoomArenaPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = use(params);
  const roomCode = rawCode.trim().toUpperCase();

  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Tokens stored locally for host / captain A / captain B
  const [tokens, setTokens] = useState<StoredRoomTokens>({});
  const clientIdRef = useRef<string>("");

  // Online & live reactions
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [reactions, setReactions] = useState<LiveReaction[]>([]);
  const lastReactionTsRef = useRef<number>(Date.now() - 5000);
  const broadcastChannelRef = useRef<ReturnType<
    NonNullable<ReturnType<typeof getSupabaseBrowserClient>>["channel"]
  > | null>(null);

  // Audio & Modals
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [poolModalOpen, setPoolModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [activeRevealPick, setActiveRevealPick] = useState<PickPublic | null>(null);
  const [isReplayInspect, setIsReplayInspect] = useState(false);
  const [showCoinFlip, setShowCoinFlip] = useState(false);

  // Lobby claim form state
  const [claimingTeam, setClaimingTeam] = useState<TeamSide | null>(null);
  const [captainNickname, setCaptainNickname] = useState("");
  const [joinPasscode, setJoinPasscode] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [pickingBoxIndex, setPickingBoxIndex] = useState<number | null>(null);
  const [mobileRosterTab, setMobileRosterTab] = useState<TeamSide | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Track seen picks & previous status to trigger animations once across all clients
  const seenPickIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef<boolean>(false);
  const prevStatusRef = useRef<string | null>(null);
  const autoTimeoutTriggeredForPickRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    clientIdRef.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : String(Math.random());
    setTokens(loadRoomTokens(roomCode));
  }, [roomCode]);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  const syncRoomState = useCallback(async () => {
    try {
      const qs = clientIdRef.current
        ? `?clientId=${encodeURIComponent(clientIdRef.current)}`
        : "";
      const res = await fetch(`/api/rooms/${roomCode}${qs}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "加载房间失败");
      }

      const payload = data as RoomStatePayload;
      setState(payload);
      setLoadError(null);
      if (typeof payload.onlineCount === "number") {
        setOnlineCount(payload.onlineCount);
      }

      // Detect transition from lobby -> playing to show coin flip
      if (
        prevStatusRef.current === "lobby" &&
        payload.room.status === "playing"
      ) {
        setShowCoinFlip(true);
      } else if (
        !initialLoadedRef.current &&
        payload.room.status === "playing" &&
        payload.picks.length === 0 &&
        payload.room.startedAt &&
        Date.now() - new Date(payload.room.startedAt).getTime() < 4500
      ) {
        setShowCoinFlip(true);
      }

      // Detect newly opened boxes to play reveal ceremony for everyone
      if (!initialLoadedRef.current) {
        payload.picks.forEach((pk) => seenPickIdsRef.current.add(pk.id));
        if (payload.room.status === "finished") {
          setReportModalOpen(true);
        }
        initialLoadedRef.current = true;
      } else {
        const newlyOpened = payload.picks.filter(
          (pk) => !seenPickIdsRef.current.has(pk.id)
        );
        if (newlyOpened.length > 0) {
          newlyOpened.forEach((pk) => seenPickIdsRef.current.add(pk.id));
          const latest = newlyOpened[newlyOpened.length - 1];
          setIsReplayInspect(false);
          setActiveRevealPick(latest);
        }
        // Reset seen picks if host started a rematch
        if (
          prevStatusRef.current &&
          prevStatusRef.current !== "lobby" &&
          payload.room.status === "lobby"
        ) {
          seenPickIdsRef.current.clear();
          setReportModalOpen(false);
          setActiveRevealPick(null);
        }
      }

      prevStatusRef.current = payload.room.status;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "加载房间失败");
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  // Initial fetch
  useEffect(() => {
    syncRoomState();
  }, [syncRoomState]);

  // Realtime Subscription (Supabase mode) OR Polling (Local Demo mode)
  const runtimeMode = state?.mode;
  const roomId = state?.room.id;

  useEffect(() => {
    if (!runtimeMode || !roomId) return;

    if (runtimeMode === "supabase") {
      const sb = getSupabaseBrowserClient();
      if (!sb) return;

      const channel = sb
        .channel(`room:${roomCode}`, {
          config: {
            presence: { key: clientIdRef.current || "viewer" },
            broadcast: { self: false },
          },
        })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "rooms",
            filter: `id=eq.${roomId}`,
          },
          () => {
            syncRoomState();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "room_picks",
            filter: `room_id=eq.${roomId}`,
          },
          () => {
            syncRoomState();
          }
        )
        .on("presence", { event: "sync" }, () => {
          const presenceState = channel.presenceState();
          const count = Object.keys(presenceState).length;
          setOnlineCount(Math.max(1, count));
        })
        .on("broadcast", { event: "reaction" }, ({ payload }) => {
          const incoming = payload as LiveReaction;
          if (!incoming?.id) return;
          setReactions((prev) => [...prev.slice(-20), incoming]);
          soundEngine.playReactionPop();
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.track({ joinedAt: Date.now() });
          }
        });

      broadcastChannelRef.current = channel;

      // Safety fallback heartbeat every 12s in case realtime misses anything
      const fallbackInterval = setInterval(syncRoomState, 12_000);

      return () => {
        clearInterval(fallbackInterval);
        broadcastChannelRef.current = null;
        sb.removeChannel(channel);
      };
    }

    // Local demo mode: crisp 1.2s polling for room state + reactions
    const interval = setInterval(async () => {
      syncRoomState();
      try {
        const res = await fetch(
          `/api/rooms/${roomCode}/react?since=${lastReactionTsRef.current}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { reactions: LiveReaction[] };
          if (data.reactions?.length > 0) {
            const maxTs = Math.max(...data.reactions.map((r) => r.createdAt));
            lastReactionTsRef.current = maxTs;
            setReactions((prev) => {
              const existingIds = new Set(prev.map((x) => x.id));
              const fresh = data.reactions.filter((r) => !existingIds.has(r.id));
              if (fresh.length === 0) return prev;
              return [...prev.slice(-20), ...fresh];
            });
          }
        }
      } catch {
        // ignore polling error
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [runtimeMode, roomId, roomCode, syncRoomState]);

  // Auto-prune displayed reactions after 4.5s
  useEffect(() => {
    if (reactions.length === 0) return;
    const timer = setInterval(() => {
      const cutoff = Date.now() - 4500;
      setReactions((prev) => prev.filter((r) => r.createdAt > cutoff));
    }, 800);
    return () => clearInterval(timer);
  }, [reactions.length]);

  // Countdown timer & automatic timeout pick
  const room = state?.room ?? null;
  const picks = state?.picks ?? [];

  useEffect(() => {
    if (!room || room.status !== "playing" || !room.turnDeadlineAt) {
      setSecondsLeft(null);
      return;
    }

    const updateTick = () => {
      const diffMs = new Date(room.turnDeadlineAt!).getTime() - Date.now();
      const secs = Math.max(0, Math.ceil(diffMs / 1000));
      setSecondsLeft(secs);

      if (
        diffMs <= 0 &&
        autoTimeoutTriggeredForPickRef.current !== room.currentPickNo
      ) {
        autoTimeoutTriggeredForPickRef.current = room.currentPickNo;
        fetch(`/api/rooms/${roomCode}/pick`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoTimeout: true }),
        })
          .then(() => syncRoomState())
          .catch(() => {});
      }
    };

    updateTick();
    const timer = setInterval(updateTick, 500);
    return () => clearInterval(timer);
  }, [room, roomCode, syncRoomState]);

  // Open final report cleanly once the 20th reveal modal closes
  const handleRevealClose = useCallback(() => {
    setActiveRevealPick(null);
    if (state?.room.status === "finished" && !isReplayInspect) {
      setReportModalOpen(true);
    }
  }, [state?.room.status, isReplayInspect]);

  const picksByBox = useMemo(() => {
    const map = new Map<number, PickPublic>();
    for (const pk of picks) {
      map.set(pk.boxIndex, pk);
    }
    return map;
  }, [picks]);

  const isHost = Boolean(tokens.hostToken);
  const isCaptainA = Boolean(tokens.captainAToken);
  const isCaptainB = Boolean(tokens.captainBToken);
  const isDualLocalController = isCaptainA && isCaptainB;

  const canPickNow = Boolean(
    room &&
      room.status === "playing" &&
      !showCoinFlip &&
      !activeRevealPick &&
      ((room.currentTurn === "A" && isCaptainA) ||
        (room.currentTurn === "B" && isCaptainB))
  );

  const handleCopyInvite = async (type: "link" | "code") => {
    try {
      const value =
        type === "code"
          ? roomCode
          : typeof window !== "undefined"
            ? window.location.href
            : roomCode;
      await navigator.clipboard.writeText(value);
      showToast(type === "code" ? `已复制房间码 ${roomCode}` : "已复制约战/观战链接，快发给球友！");
    } catch {
      showToast("复制失败，请手动复制地址栏链接");
    }
  };

  const handleClaimSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimingTeam || !captainNickname.trim()) return;
    setBusyAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          team: claimingTeam,
          captainName: captainNickname.trim(),
          passcode: joinPasscode.trim() || undefined,
          existingToken:
            claimingTeam === "A" ? tokens.captainAToken : tokens.captainBToken,
          hostToken: tokens.hostToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "入座失败");

      const patch =
        claimingTeam === "A"
          ? { captainAToken: data.captainToken }
          : { captainBToken: data.captainToken };
      saveRoomTokens(roomCode, patch);
      setTokens((prev) => ({ ...prev, ...patch }));
      setClaimingTeam(null);
      setCaptainNickname("");
      setJoinPasscode("");
      showToast(`已入座成为 ${claimingTeam === "A" ? room?.teamAName : room?.teamBName} 队长！`);
      await syncRoomState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "入座失败");
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleReady = async (team: TeamSide) => {
    setBusyAction(true);
    setActionError(null);
    try {
      const token = team === "A" ? tokens.captainAToken : tokens.captainBToken;
      const res = await fetch(`/api/rooms/${roomCode}/ready`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_ready", team, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "准备操作失败");
      await syncRoomState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "准备操作失败");
    } finally {
      setBusyAction(false);
    }
  };

  const handleHostAction = async (
    action: "host_start" | "local_dual_seat",
    firstTeam: TeamSide | "random" = "random"
  ) => {
    setBusyAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/ready`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          hostToken: tokens.hostToken,
          firstTeam,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "开局失败");

      if (data.captainAToken || data.captainBToken) {
        const patch = {
          captainAToken: data.captainAToken || tokens.captainAToken,
          captainBToken: data.captainBToken || tokens.captainBToken,
        };
        saveRoomTokens(roomCode, patch);
        setTokens((prev) => ({ ...prev, ...patch }));
      }
      await syncRoomState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "开局失败");
    } finally {
      setBusyAction(false);
    }
  };

  const handlePickBox = async (boxIndex: number) => {
    if (!room || !room.currentTurn || !canPickNow) return;
    setPickingBoxIndex(boxIndex);
    setActionError(null);
    try {
      const token =
        room.currentTurn === "A" ? tokens.captainAToken : tokens.captainBToken;
      const res = await fetch(`/api/rooms/${roomCode}/pick`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boxIndex, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "拆盒失败");

      // Immediately show reveal locally and mark pick seen so realtime doesn't duplicate
      const openedPick = data.pick as PickPublic;
      seenPickIdsRef.current.add(openedPick.id);
      setIsReplayInspect(false);
      setActiveRevealPick(openedPick);
      await syncRoomState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "拆盒失败");
    } finally {
      setPickingBoxIndex(null);
    }
  };

  const handleRematch = async () => {
    if (!tokens.hostToken) return;
    setBusyAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/rematch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostToken: tokens.hostToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "重置失败");
      seenPickIdsRef.current.clear();
      setReportModalOpen(false);
      setActiveRevealPick(null);
      showToast("已重新洗牌重置，准备开启新一局！");
      await syncRoomState();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "重置失败");
    } finally {
      setBusyAction(false);
    }
  };

  const handleSendReaction = async (kind: "emoji" | "danmaku", content: string) => {
    const sender =
      isCaptainA && !isCaptainB
        ? room?.captainAName || "红队队长"
        : isCaptainB && !isCaptainA
          ? room?.captainBName || "蓝队队长"
          : isHost
            ? "房主"
            : "观战球迷";

    const localItem: LiveReaction = {
      id: `${Date.now()}-${Math.random()}`,
      kind,
      content,
      sender,
      createdAt: Date.now(),
    };
    setReactions((prev) => [...prev.slice(-20), localItem]);
    soundEngine.playReactionPop();

    if (runtimeMode === "supabase" && broadcastChannelRef.current) {
      broadcastChannelRef.current
        .send({
          type: "broadcast",
          event: "reaction",
          payload: localItem,
        })
        .catch(() => {});
    } else {
      fetch(`/api/rooms/${roomCode}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, content, sender }),
      }).catch(() => {});
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-slate-300">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-400/20 border-t-amber-400" />
        <p className="text-sm font-semibold tracking-wider">正在连线选秀主舞台 #{roomCode}...</p>
      </div>
    );
  }

  if (loadError || !state || !room) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="glass-stage max-w-md rounded-3xl p-8">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
          <h1 className="text-xl font-black text-white">无法进入房间 #{roomCode}</h1>
          <p className="mt-2 text-sm text-slate-400">{loadError || "房间不存在"}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"
            >
              返回首页
            </Link>
            <Link
              href="/create"
              className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-black text-slate-950 hover:bg-amber-300"
            >
              创建新房间
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const teamAStats = computeTeamStats(picks, "A");
  const teamBStats = computeTeamStats(picks, "B");
  const latestPickId = picks.length > 0 ? picks[picks.length - 1].id : undefined;

  return (
    <div className="relative min-h-screen pb-10">
      <div className="pointer-events-none fixed inset-0 court-grid-overlay opacity-50" />

      {/* Top Broadcast Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050811]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Left: Back + Title + Code */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:h-9 sm:w-9"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="truncate text-xs font-black text-white sm:text-base">
                  {room.title}
                </h1>
                <button
                  type="button"
                  onClick={() => handleCopyInvite("code")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-black tracking-wider text-amber-200 hover:bg-amber-500/25 sm:px-2 sm:text-xs sm:tracking-widest"
                >
                  {room.code}
                  <Copy className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </button>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400 sm:gap-2 sm:text-[11px]">
                <span className="inline-flex shrink-0 items-center gap-1 text-emerald-300">
                  <Radio className="h-2.5 w-2.5 animate-pulse text-red-400 sm:h-3 sm:w-3" />
                  {onlineCount}人在线
                </span>
                <span>·</span>
                <span className="shrink-0">{room.draftMode === "snake" ? "蛇形" : "交替"}</span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden text-slate-500 sm:inline">
                  {state.mode === "supabase" ? "Supabase 联机" : "本地演示模式"}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Live Remaining Star Counter */}
          <RemainingStarCounter
            remaining={state.remainingStars}
            className="hidden xl:flex"
          />

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setPoolModalOpen(true)}
              title="查看 20 人大名单"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 sm:h-9 sm:px-3"
            >
              <Users className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">20人名单</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyInvite("link")}
              className="inline-flex h-8 shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-2.5 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/25 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="sm:hidden">分享</span>
              <span className="hidden sm:inline">分享约战/观战</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? "关闭音效" : "开启音效"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:h-9 sm:w-9"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Remaining Star Counter Strip */}
        <div className="border-t border-white/5 px-3 py-1.5 xl:hidden">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
            <span className="shrink-0 text-[10px] font-bold tracking-wider text-slate-500">
              剩余
            </span>
            <RemainingStarCounter remaining={state.remainingStars} />
          </div>
        </div>
      </header>

      {/* Toast & Action Error */}
      {toast && (
        <div className="fixed right-5 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-950/90 px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-[1440px] px-4 pt-5 sm:px-6">
        {actionError && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-red-500/45 bg-red-950/60 px-4 py-3 text-xs font-semibold text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="text-red-300 hover:text-white">
              关闭
            </button>
          </div>
        )}

        {/* ================================================================ */}
        {/* STAGE 1: LOBBY (WAITING FOR CAPTAINS & READY)                    */}
        {/* ================================================================ */}
        {room.status === "lobby" && (
          <div className="mx-auto max-w-4xl">
            <div className="glass-stage overflow-hidden rounded-3xl p-6 sm:p-8">
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-bold tracking-widest text-amber-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  20 盲盒已封箱待命 · 等待两位队长就位
                </span>
                <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  队长入座 · 约战即将打响
                </h2>
                <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
                  把当前页面链接发给对手与围观球友；两位队长入座并点击「准备就绪」后，系统立即加密洗牌并抛硬币决定先手。
                </p>
              </div>

              {/* Red vs Blue Captain Seat Cards */}
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {(["A", "B"] as TeamSide[]).map((team) => {
                  const isA = team === "A";
                  const teamName = isA ? room.teamAName : room.teamBName;
                  const captainName = isA ? room.captainAName : room.captainBName;
                  const isReady = isA ? room.captainAReady : room.captainBReady;
                  const isMine = isA ? isCaptainA : isCaptainB;

                  return (
                    <div
                      key={team}
                      className={cn(
                        "relative overflow-hidden rounded-3xl border p-6 transition",
                        isA
                          ? "border-red-500/35 bg-gradient-to-b from-red-950/35 to-slate-950/80"
                          : "border-blue-500/35 bg-gradient-to-b from-blue-950/35 to-slate-950/80"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black",
                            isA
                              ? "bg-red-500/20 text-red-200 border border-red-400/40"
                              : "bg-blue-500/20 text-blue-200 border border-blue-400/40"
                          )}
                        >
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              isA ? "bg-red-400" : "bg-blue-400"
                            )}
                          />
                          {teamName}
                        </span>

                        {isReady ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                            <Check className="h-3 w-3" />
                            已就绪
                          </span>
                        ) : captainName ? (
                          <span className="text-[11px] font-semibold text-slate-400">
                            等待确认准备
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-300/80">
                            虚位以待
                          </span>
                        )}
                      </div>

                      <div className="mt-5 text-center">
                        <div className="text-xl font-black text-white">
                          {captainName ? captainName : "尚未有队长入座"}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {isMine
                            ? "你当前执掌本队选秀权"
                            : captainName
                              ? "队长已就位"
                              : "点击下方按钮认领本队队长席位"}
                        </p>
                      </div>

                      <div className="mt-6">
                        {isMine ? (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleToggleReady(team)}
                            className={cn(
                              "w-full rounded-2xl py-3 text-sm font-black transition",
                              isReady
                                ? "border border-white/20 bg-white/10 text-slate-200 hover:bg-white/15"
                                : "bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.4)] hover:brightness-110"
                            )}
                          >
                            {isReady ? "取消准备" : "点击准备就绪"}
                          </button>
                        ) : !captainName || isHost ? (
                          <button
                            type="button"
                            onClick={() => {
                              setClaimingTeam(team);
                              setCaptainNickname(captainName || "");
                            }}
                            className={cn(
                              "w-full rounded-2xl py-3 text-sm font-black text-white transition",
                              isA
                                ? "bg-gradient-to-r from-red-500 to-rose-600 shadow-[0_0_22px_rgba(239,68,68,0.35)] hover:brightness-110"
                                : "bg-gradient-to-r from-blue-500 to-indigo-600 shadow-[0_0_22px_rgba(59,130,246,0.35)] hover:brightness-110"
                            )}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <UserCheck className="h-4 w-4" />
                              {captainName ? "房主接管/改名" : `成为 ${teamName} 队长`}
                            </span>
                          </button>
                        ) : (
                          <div className="rounded-2xl border border-white/10 bg-black/30 py-3 text-center text-xs font-semibold text-slate-400">
                            <Eye className="mr-1 inline h-3.5 w-3.5" />
                            观战等待开局中
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Inline Claim Modal/Panel */}
              {claimingTeam && (
                <form
                  onSubmit={handleClaimSeat}
                  className="mt-6 rounded-2xl border border-amber-400/40 bg-slate-950/90 p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-black text-amber-200">
                      认领 {claimingTeam === "A" ? room.teamAName : room.teamBName} 队长席位
                    </h3>
                    <button
                      type="button"
                      onClick={() => setClaimingTeam(null)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      取消
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      maxLength={18}
                      value={captainNickname}
                      onChange={(e) => setCaptainNickname(e.target.value)}
                      placeholder="输入你的队长昵称（如：老张）"
                      className="rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                    {room.hasPasscode && !isHost && (
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          required
                          value={joinPasscode}
                          onChange={(e) => setJoinPasscode(e.target.value)}
                          placeholder="输入房间队长口令"
                          className="w-full rounded-xl border border-white/15 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={busyAction || !captainNickname.trim()}
                      className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-40"
                    >
                      {busyAction ? "提交中..." : "确认入座"}
                    </button>
                  </div>
                </form>
              )}

              {/* Host Control Deck */}
              {isHost && (
                <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-slate-300">
                    <span className="font-black text-amber-300">房主控制区：</span>
                    支持线上双人约战，也支持线下聚会投屏「同机双人轮流拆盒」。
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {room.captainAName && room.captainBName && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleHostAction("host_start", "random")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        立即抛硬币开局
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleHostAction("local_dual_seat", "random")}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" />
                      同机双人试玩 / 投屏模式
                    </button>
                  </div>
                </div>
              )}
            </div>

            <SpectatorBar reactions={reactions} onSendReaction={handleSendReaction} />
          </div>
        )}

        {/* ================================================================ */}
        {/* STAGE 2 & 3: LIVE DRAFT ARENA & FINISHED BOARD                   */}
        {/* ================================================================ */}
        {room.status !== "lobby" && (
          <>
            {/* Mobile Compact Scoreboard + Drawer Toggle */}
            <div className="mb-4 grid grid-cols-2 gap-2.5 lg:hidden">
              {(["A", "B"] as TeamSide[]).map((side) => {
                const isA = side === "A";
                const stats = isA ? teamAStats : teamBStats;
                const active = room.currentTurn === side;
                return (
                  <button
                    key={side}
                    type="button"
                    onClick={() =>
                      setMobileRosterTab((cur) => (cur === side ? null : side))
                    }
                    className={cn(
                      "rounded-2xl border p-3 text-left transition",
                      isA
                        ? "border-red-500/35 bg-red-950/30"
                        : "border-blue-500/35 bg-blue-950/30",
                      active && (isA ? "ring-2 ring-red-400" : "ring-2 ring-blue-400")
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-black text-white">
                      <span className="truncate">
                        {isA ? room.teamAName : room.teamBName}
                      </span>
                      <span className="font-mono text-amber-300">
                        {stats.totalStars}★
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-300">
                      <span>已抽 {stats.count}/10</span>
                      <span className="underline opacity-80">
                        {mobileRosterTab === side ? "收起名单" : "查看阵容"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {mobileRosterTab && (
              <div className="mb-4 lg:hidden">
                <TeamRosterPanel
                  team={mobileRosterTab}
                  teamName={
                    mobileRosterTab === "A" ? room.teamAName : room.teamBName
                  }
                  captainName={
                    mobileRosterTab === "A"
                      ? room.captainAName
                      : room.captainBName
                  }
                  picks={picks}
                  isActiveTurn={room.currentTurn === mobileRosterTab}
                  isMySeat={mobileRosterTab === "A" ? isCaptainA : isCaptainB}
                  latestPickId={latestPickId}
                  onInspectPick={(pk) => {
                    setIsReplayInspect(true);
                    setActiveRevealPick(pk);
                  }}
                />
              </div>
            )}

            {/* Desktop 3-Column Live Broadcast Grid */}
            <div className="grid items-start gap-5 lg:grid-cols-12">
              {/* Left Sidebar: Team A (Red) */}
              <div className="hidden lg:col-span-3 lg:block">
                <TeamRosterPanel
                  team="A"
                  teamName={room.teamAName}
                  captainName={room.captainAName}
                  picks={picks}
                  isActiveTurn={room.currentTurn === "A"}
                  isMySeat={isCaptainA}
                  latestPickId={latestPickId}
                  onInspectPick={(pk) => {
                    setIsReplayInspect(true);
                    setActiveRevealPick(pk);
                  }}
                />
              </div>

              {/* Center Stage: Turn Banner + 4x5 20 Mystery Boxes + Spectator Bar */}
              <div className="lg:col-span-6">
                {/* Active Turn / Finished Status Banner */}
                {room.status === "finished" ? (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-500/20 px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <Trophy className="h-6 w-6 text-amber-300" />
                      <div>
                        <div className="text-sm font-black text-white">
                          20 个盲盒全部拆完！两队 10v10 阵容已锁定
                        </div>
                        <div className="text-xs text-amber-200/80">
                          {room.teamAName} {teamAStats.totalStars}★ vs{" "}
                          {room.teamBName} {teamBStats.totalStars}★
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReportModalOpen(true)}
                        className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
                      >
                        查看战报 / 导出海报
                      </button>
                      {isHost && (
                        <button
                          type="button"
                          onClick={handleRematch}
                          disabled={busyAction}
                          className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          再来一局
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <motion.div
                    layout
                    className={cn(
                      "mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-lg",
                      room.currentTurn === "A"
                        ? "border-red-400/55 bg-gradient-to-r from-red-600/25 via-red-950/50 to-slate-950/80"
                        : "border-blue-400/55 bg-gradient-to-r from-blue-600/25 via-blue-950/50 to-slate-950/80"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl font-display text-lg font-black text-white shadow-inner",
                          room.currentTurn === "A" ? "bg-red-500" : "bg-blue-500"
                        )}
                      >
                        #{String(room.currentPickNo).padStart(2, "0")}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-white sm:text-base">
                            轮到{" "}
                            <span
                              className={
                                room.currentTurn === "A"
                                  ? "text-red-300"
                                  : "text-blue-300"
                              }
                            >
                              {room.currentTurn === "A"
                                ? room.teamAName
                                : room.teamBName}
                            </span>{" "}
                            拆盲盒
                          </span>
                          {canPickNow && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 animate-bounce">
                              <Sparkles className="h-2.5 w-2.5" />
                              请点选下方盲盒
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300">
                          {canPickNow
                            ? isDualLocalController
                              ? `同机双人模式：当前代表 ${
                                  room.currentTurn === "A"
                                    ? room.teamAName
                                    : room.teamBName
                                } 选盒`
                              : "点击任意未开启盲盒立即揭晓！"
                            : `正在观看 ${
                                room.currentTurn === "A"
                                  ? room.captainAName || "红队队长"
                                  : room.captainBName || "蓝队队长"
                              } 做出选择...`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 tabular-nums">
                      {secondsLeft !== null && (
                        <div
                          className={cn(
                            "inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-mono text-sm font-black",
                            secondsLeft <= 8
                              ? "border-red-400 bg-red-500/25 text-red-200 animate-pulse"
                              : "border-white/15 bg-black/40 text-white"
                          )}
                        >
                          <Timer className="h-4 w-4" />
                          {secondsLeft}s
                        </div>
                      )}
                      <div className="rounded-xl border border-white/10 bg-black/35 px-3 py-1.5 text-xs font-bold text-slate-300">
                        进度{" "}
                        <span className="text-white">{picks.length}</span>/
                        {TOTAL_BOX_COUNT}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* 4 x 5 Twenty Mystery Boxes Grid */}
                <div className="glass-stage rounded-3xl p-3 sm:p-4">
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-2.5">
                    {Array.from({ length: TOTAL_BOX_COUNT }, (_, idx) => {
                      const boxIndex = idx + 1;
                      const openedPick = picksByBox.get(boxIndex);
                      return (
                        <MysteryBoxCard
                          key={boxIndex}
                          boxIndex={boxIndex}
                          pick={openedPick}
                          canPick={canPickNow}
                          isPicking={pickingBoxIndex === boxIndex}
                          activeTurnTeam={room.currentTurn}
                          teamAName={room.teamAName}
                          teamBName={room.teamBName}
                          onSelect={handlePickBox}
                          onInspectPick={(pk) => {
                            setIsReplayInspect(true);
                            setActiveRevealPick(pk);
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Live Spectator Emoji & Danmaku Bar */}
                <SpectatorBar
                  reactions={reactions}
                  onSendReaction={handleSendReaction}
                />
              </div>

              {/* Right Sidebar: Team B (Blue) */}
              <div className="hidden lg:col-span-3 lg:block">
                <TeamRosterPanel
                  team="B"
                  teamName={room.teamBName}
                  captainName={room.captainBName}
                  picks={picks}
                  isActiveTurn={room.currentTurn === "B"}
                  isMySeat={isCaptainB}
                  latestPickId={latestPickId}
                  onInspectPick={(pk) => {
                    setIsReplayInspect(true);
                    setActiveRevealPick(pk);
                  }}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Overlays & Modals */}
      <CoinFlipOverlay
        visible={showCoinFlip}
        firstTeam={room.firstTeam}
        teamAName={room.teamAName}
        teamBName={room.teamBName}
        onFinish={() => setShowCoinFlip(false)}
      />

      <RevealModal
        pick={activeRevealPick}
        teamAName={room.teamAName}
        teamBName={room.teamBName}
        isReplayInspect={isReplayInspect}
        onClose={handleRevealClose}
      />

      <PoolPreviewModal
        open={poolModalOpen}
        players={state.poolPlayers}
        picks={picks}
        teamAName={room.teamAName}
        teamBName={room.teamBName}
        onClose={() => setPoolModalOpen(false)}
      />

      <FinalReportModal
        open={reportModalOpen}
        room={room}
        picks={picks}
        isHost={isHost}
        rematching={busyAction}
        onRematch={handleRematch}
        onClose={() => setReportModalOpen(false)}
      />
    </div>
  );
}
