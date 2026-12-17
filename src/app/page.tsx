"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Crown,
  Eye,
  Flame,
  Lock,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { JerseyBadge } from "@/components/JerseyBadge";
import { RarityPill } from "@/components/RarityPill";

export default function HomePage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [runtimeMode, setRuntimeMode] = useState<"supabase" | "local" | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => setRuntimeMode(d.mode))
      .catch(() => {});
  }, []);

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cleaned) return;
    router.push(`/room/${cleaned}`);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Subtle arena grid & court half-circle watermark */}
      <div className="pointer-events-none fixed inset-0 court-grid-overlay opacity-70" />
      <svg
        className="pointer-events-none fixed left-1/2 top-0 -translate-x-1/2 w-[1100px] h-[520px] opacity-[0.07]"
        viewBox="0 0 1100 520"
        fill="none"
      >
        <circle cx="550" cy="40" r="320" stroke="#F59E0B" strokeWidth="1.5" />
        <circle cx="550" cy="40" r="110" stroke="#F8FAFC" strokeWidth="1.2" />
        <line x1="0" y1="40" x2="1100" y2="40" stroke="#F8FAFC" strokeWidth="1" />
      </svg>

      {/* Top Navigation */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 shadow-[0_0_24px_rgba(245,158,11,0.45)] sm:h-10 sm:w-10">
            <Trophy className="h-4 w-4 text-slate-950 stroke-[2.5] sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="truncate whitespace-nowrap font-display text-base font-black tracking-wider text-white sm:text-xl">
                ZBA DRAFT LIVE
              </span>
              <span className="hidden shrink-0 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300 sm:inline-block">
                20-BOX
              </span>
            </div>
            <p className="truncate text-[10px] tracking-wide text-slate-400 sm:text-[11px]">
              篮球运动员盲盒约战分队秀
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {runtimeMode && (
            <div className="hidden md:flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/70 px-3 py-1 text-xs text-slate-300 whitespace-nowrap">
              <span
                className={`h-2 w-2 rounded-full ${
                  runtimeMode === "supabase"
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-amber-400 shadow-[0_0_8px_#fbbf24]"
                }`}
              />
              {runtimeMode === "supabase" ? "Supabase 实时联机就绪" : "本地演示模式"}
            </div>
          )}
          <Link
            href="/roster"
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
          >
            <Users className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">ZBA 球员库</span>
            <span className="sm:hidden">球员库</span>
          </Link>
          <Link
            href="/create"
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 hover:border-amber-300/70 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>新建</span>
            <span className="hidden sm:inline">约战</span>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-6 sm:px-8 lg:pt-12">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Copy & CTA */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-amber-200">
                <Radio className="h-3.5 w-3.5 text-red-400 animate-pulse" />
                <span>双队长实时约战 · 多人在线观战拆盲盒 · 零透视公平洗牌</span>
              </div>

              <h1 className="font-display text-4xl font-black leading-[1.1] tracking-tight text-white sm:text-6xl">
                篮球选秀夜
                <span className="mt-1 block bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                  20 盲盒巅峰分队
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                将 20 位篮球运动员按{" "}
                <span className="font-bold text-amber-300">4个5星</span>、
                <span className="font-bold text-purple-300">4个4星</span>、
                <span className="font-bold text-sky-300">8个3星</span>、
                <span className="font-bold text-emerald-300">4个2星</span>{" "}
                密封入盒。两位队长在线抛硬币定先手、轮流盲拆组队，全员围观每一发 5 星金光时刻！
              </p>

              {/* Star Pool Quota Visual Strip */}
              <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                {([
                  [5, 4],
                  [4, 4],
                  [3, 8],
                  [2, 4],
                ] as const).map(([stars, qty]) => (
                  <span key={stars} className="inline-flex items-center gap-1 whitespace-nowrap">
                    <RarityPill stars={stars} />
                    <span className="text-xs font-mono text-slate-400">×{qty}</span>
                  </span>
                ))}
              </div>

              {/* Action Controls */}
              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-stretch">
                <Link
                  href="/create"
                  className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-7 py-4 text-base font-black text-slate-950 shadow-[0_0_35px_rgba(245,158,11,0.4)] transition hover:scale-[1.02] hover:shadow-[0_0_45px_rgba(245,158,11,0.6)] active:scale-[0.99]"
                >
                  <span className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
                  <Swords className="h-5 w-5" />
                  <span>创建盲盒约战房</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <form
                  onSubmit={handleJoinRoom}
                  className="flex flex-1 max-w-sm items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/75 p-1.5 pl-4 backdrop-blur-md focus-within:border-sky-400/60 focus-within:ring-2 focus-within:ring-sky-500/20"
                >
                  <input
                    type="text"
                    maxLength={8}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="输入 6 位房间码"
                    className="w-full bg-transparent font-mono text-sm font-bold tracking-[0.2em] text-white placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!roomCode.trim()}
                    className="shrink-0 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    进入/观战
                  </button>
                </form>
              </div>
            </motion.div>
          </div>

          {/* Right Luxury Collector Pack Visual Showcase */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative mx-auto max-w-md"
            >
              {/* Back glow */}
              <div className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-red-500/20 via-amber-400/25 to-blue-500/25 blur-3xl" />

              <div className="relative grid grid-cols-2 gap-3.5">
                {/* Featured 5-Star Mythic Card */}
                <div className="col-span-2 rounded-2xl p-[1.5px] mythic-gold-ring shadow-[0_12px_48px_rgba(245,158,11,0.35)]">
                  <div className="relative overflow-hidden rounded-[15px] bg-gradient-to-br from-[#2B1D07] via-[#120E09] to-[#080B14] p-4">
                    <div className="pointer-events-none absolute inset-0 prizm-foil opacity-70" />
                    <div className="relative flex items-center gap-4">
                      <JerseyBadge
                        name="斯蒂芬·库里"
                        stars={5}
                        jerseyNumber="30"
                        position="PG"
                        team="A"
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/60 px-2 py-0.5 text-[10px] font-black tracking-widest text-amber-200">
                            <Crown className="h-3 w-3 fill-amber-300" />
                            5★ MYTHIC PRIZM
                          </span>
                          <span className="rounded bg-red-500/25 border border-red-400/50 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                            红队 #01签
                          </span>
                        </div>
                        <h3 className="mt-1.5 truncate text-xl font-black text-white">
                          斯蒂芬·库里
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-amber-200/80">
                          过半场就在射程内，晚安安终结者
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sealed Collector Mystery Box #07 */}
                <div className="group relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#172038] via-[#0E1528] to-[#080C17] p-4 shadow-xl">
                  <div className="pointer-events-none absolute inset-0 prizm-foil" />
                  <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                  <div className="relative flex flex-col items-center py-3 text-center">
                    <div className="mb-2 flex items-center gap-1 text-[10px] font-bold tracking-[0.2em] text-amber-300/80">
                      <Lock className="h-3 w-3" />
                      SEALED BOX
                    </div>
                    <div className="font-display text-4xl font-black tracking-tight text-white/95">
                      #07
                    </div>
                    <div className="mt-2 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-slate-300">
                      服务端加密封盒
                    </div>
                  </div>
                </div>

                {/* 4-Star Violet All-Star Card */}
                <div className="relative overflow-hidden rounded-2xl border border-purple-400/50 bg-gradient-to-br from-[#231140] via-[#120D23] to-[#090C18] p-4 shadow-[0_8px_30px_rgba(168,85,247,0.28)]">
                  <div className="pointer-events-none absolute inset-0 prizm-foil opacity-60" />
                  <div className="relative flex flex-col items-center text-center">
                    <JerseyBadge
                      name="东契奇"
                      stars={4}
                      jerseyNumber="77"
                      position="PG"
                      team="B"
                      size="md"
                    />
                    <div className="mt-2 text-sm font-extrabold text-white truncate max-w-full">
                      卢卡·东契奇
                    </div>
                    <div className="mt-1">
                      <RarityPill stars={4} compact />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Feature Highlights */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Crown,
              color: "text-amber-300 bg-amber-500/15 border-amber-400/30",
              title: "精准 4-4-8-4 盲盒池",
              desc: "自由录入 20 位联赛球员，支持批量粘贴与预设模板，自动校验 4个5星 / 4个4星 / 8个3星 / 4个2星。",
            },
            {
              icon: ShieldCheck,
              color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/30",
              title: "防抓包零透视洗牌",
              desc: "服务端加密洗牌封盒，未拆盲盒绝不下发球员数据，并发防双击，保证选人百分百公平。",
            },
            {
              icon: Eye,
              color: "text-sky-300 bg-sky-500/15 border-sky-400/30",
              title: "多人实时直播观战",
              desc: "分享链接即可进入观战席，全员同步 3D 翻卡特效、剩余星级记牌器、在线人数与表情弹幕。",
            },
            {
              icon: Flame,
              color: "text-red-300 bg-red-500/15 border-red-400/30",
              title: "一键生成分队海报",
              desc: "20 盒拆完即刻生成 10v10 豪华阵容对比，支持复制微信群战报与导出高清 PNG 分队海报。",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="glass-stage group rounded-2xl p-5 transition hover:border-white/20 hover:-translate-y-0.5"
              >
                <div
                  className={`mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Quick Footer */}
        <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>ZBA Mystery Box Draft · Next.js + Supabase Realtime · Vercel Ready</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> 2 队长约战 · 不限人数观战
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
