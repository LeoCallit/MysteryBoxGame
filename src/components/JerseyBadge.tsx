"use client";

import React, { useState } from "react";
import type { StarTier, TeamSide } from "@/types/game";
import { cn } from "@/lib/utils";

interface JerseyBadgeProps {
  name: string;
  stars: StarTier;
  jerseyNumber?: string;
  position?: string;
  avatarUrl?: string;
  team?: TeamSide;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-9 h-9",
  md: "w-12 h-12",
  lg: "w-20 h-20",
  xl: "w-28 h-28",
};

const PALETTES: Record<
  StarTier,
  {
    bg1: string;
    bg2: string;
    trim: string;
    num: string;
    ring: string;
  }
> = {
  5: {
    bg1: "#3B2605",
    bg2: "#160F04",
    trim: "#FBBF24",
    num: "#FEF08A",
    ring: "ring-amber-400/70",
  },
  4: {
    bg1: "#2E1065",
    bg2: "#130926",
    trim: "#C084FC",
    num: "#F3E8FF",
    ring: "ring-purple-400/70",
  },
  3: {
    bg1: "#0C3559",
    bg2: "#08172B",
    trim: "#38BDF8",
    num: "#E0F2FE",
    ring: "ring-sky-400/60",
  },
  2: {
    bg1: "#064E3B",
    bg2: "#071E1A",
    trim: "#34D399",
    num: "#D1FAE5",
    ring: "ring-emerald-400/55",
  },
};

export function JerseyBadge({
  name,
  stars,
  jerseyNumber,
  position,
  avatarUrl,
  team,
  size = "md",
  className,
}: JerseyBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[stars];
  const displayNumber = jerseyNumber?.trim() || name.slice(0, 1).toUpperCase() || "?";
  const isNumeric = /^\d+$/.test(displayNumber);

  const teamRing =
    team === "A"
      ? "ring-red-500/80"
      : team === "B"
        ? "ring-blue-500/80"
        : palette.ring;

  if (avatarUrl && !imgFailed) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl ring-2 shadow-lg bg-slate-900",
          SIZE_MAP[size],
          teamRing,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        {position && size !== "sm" && (
          <span className="absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 py-0.5 text-[9px] font-bold tracking-wider text-white/90">
            {position}
          </span>
        )}
      </div>
    );
  }

  const gradId = `jersey-grad-${stars}-${displayNumber.replace(/\W/g, "")}-${size}`;

  return (
    <div
      className={cn(
        "relative shrink-0 flex items-center justify-center rounded-xl overflow-hidden ring-1 shadow-inner select-none",
        SIZE_MAP[size],
        teamRing,
        className
      )}
      style={{
        background: `radial-gradient(circle at 30% 20%, ${palette.bg1}, ${palette.bg2})`,
      }}
    >
      <svg
        viewBox="0 0 80 80"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.trim} stopOpacity="0.34" />
            <stop offset="50%" stopColor={palette.bg1} stopOpacity="0.95" />
            <stop offset="100%" stopColor={palette.bg2} stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Subtle basketball court arc watermark */}
        <circle
          cx="40"
          cy="40"
          r="34"
          stroke={palette.trim}
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Stylized Basketball Jersey Silhouette */}
        <path
          d="M23 12 L31 12 C32 19 36 22 40 22 C44 22 48 19 49 12 L57 12 L64 24 C59 27 57 32 57 39 L57 67 C57 69 55 71 53 71 L27 71 C25 71 23 69 23 67 L23 39 C23 32 21 27 16 24 L23 12 Z"
          fill={`url(#${gradId})`}
          stroke={palette.trim}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Jersey side stripe accents */}
        <path
          d="M24 38 L24 66 M56 38 L56 66"
          stroke={palette.num}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Collar trim */}
        <path
          d="M31 12 C32 20 36 24 40 24 C44 24 48 20 49 12"
          stroke={palette.num}
          strokeOpacity="0.7"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Jersey Number / Initial */}
        <text
          x="40"
          y={isNumeric ? "51" : "50"}
          textAnchor="middle"
          fill={palette.num}
          fontWeight="900"
          fontSize={displayNumber.length >= 2 ? "22" : "25"}
          style={{
            fontFamily: "Impact, DIN Condensed, Arial Narrow, PingFang SC, sans-serif",
            letterSpacing: "-0.02em",
          }}
        >
          {displayNumber}
        </text>

        {/* Small Position Tag on bottom hem for lg/xl */}
        {position && (size === "lg" || size === "xl") && (
          <text
            x="40"
            y="64"
            textAnchor="middle"
            fill={palette.trim}
            fontWeight="700"
            fontSize="8.5"
            letterSpacing="0.12em"
          >
            {position.slice(0, 4).toUpperCase()}
          </text>
        )}
      </svg>
    </div>
  );
}
