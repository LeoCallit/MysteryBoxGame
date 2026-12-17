"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Coins, Sparkles } from "lucide-react";
import { soundEngine } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { TeamSide } from "@/types/game";

interface CoinFlipOverlayProps {
  visible: boolean;
  firstTeam: TeamSide | null;
  teamAName: string;
  teamBName: string;
  onFinish: () => void;
}

export function CoinFlipOverlay({
  visible,
  firstTeam,
  teamAName,
  teamBName,
  onFinish,
}: CoinFlipOverlayProps) {
  const [landed, setLanded] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (!visible || !firstTeam) return;
    setLanded(false);
    soundEngine.playCoinFlip();

    const landTimer = setTimeout(() => {
      setLanded(true);
      soundEngine.playReveal(4);
    }, 1200);

    const endTimer = setTimeout(() => {
      onFinishRef.current();
    }, 2600);

    return () => {
      clearTimeout(landTimer);
      clearTimeout(endTimer);
    };
  }, [visible, firstTeam]);

  if (!visible || !firstTeam) return null;

  const isA = firstTeam === "A";
  const winnerName = isA ? teamAName : teamBName;

  return (
    <div
      onClick={() => onFinishRef.current()}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/85 p-4 backdrop-blur-md"
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1.5 text-xs font-bold tracking-widest text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          20 盲盒已完成加密洗牌 · 抛硬币决定先手
        </div>

        <motion.div
          animate={
            landed
              ? { rotateY: 0, scale: [1.18, 1] }
              : { rotateY: [0, 360, 720, 1080, 1440], y: [0, -52, 0] }
          }
          transition={
            landed
              ? { type: "spring", stiffness: 240, damping: 16 }
              : { duration: 1.2, ease: "easeInOut" }
          }
          className={cn(
            "flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 shadow-[0_0_70px_rgba(245,158,11,0.55)]",
            !landed
              ? "border-amber-200 bg-gradient-to-br from-amber-200 via-amber-500 to-orange-600 text-slate-950"
              : isA
                ? "border-red-300 bg-gradient-to-br from-red-500 to-rose-700 text-white shadow-[0_0_70px_rgba(239,68,68,0.65)]"
                : "border-blue-300 bg-gradient-to-br from-blue-500 to-indigo-700 text-white shadow-[0_0_70px_rgba(59,130,246,0.65)]"
          )}
        >
          <Coins className="h-10 w-10 mb-1" />
          <span className="font-display text-2xl font-black tracking-wider">
            {landed ? (isA ? "红队先手" : "蓝队先手") : "ZBA"}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: landed ? 1 : 0.6, y: landed ? 0 : 8 }}
          className="mt-6"
        >
          {landed ? (
            <>
              <div className="text-2xl font-black text-white">
                恭喜{" "}
                <span className={isA ? "text-red-400" : "text-blue-400"}>
                  {winnerName}
                </span>{" "}
                获得首签权！
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                即将进入选秀主舞台（点击任意处立即开始）
              </p>
            </>
          ) : (
            <div className="text-lg font-bold text-amber-200">正在抛掷命运硬币...</div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
