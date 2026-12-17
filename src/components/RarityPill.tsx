"use client";

import React from "react";
import { Crown, Sparkles, Star } from "lucide-react";
import { RARITY_THEMES, REQUIRED_STAR_QUOTA, type StarTier } from "@/types/game";
import { cn } from "@/lib/utils";

export function RarityPill({
  stars,
  compact = false,
  className,
}: {
  stars: StarTier;
  compact?: boolean;
  className?: string;
}) {
  const theme = RARITY_THEMES[stars];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-bold tracking-wide select-none",
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-xs",
        theme.badgeBg,
        theme.badgeText,
        className
      )}
    >
      {stars === 5 ? (
        <Crown className={cn(compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5", "fill-amber-300 text-amber-200")} />
      ) : stars === 4 ? (
        <Sparkles className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
      ) : (
        <Star className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3", "fill-current")} />
      )}
      <span className="tabular-nums">{compact ? `${stars}★` : theme.shortLabel}</span>
    </span>
  );
}

export function StarDots({
  stars,
  size = "sm",
  className,
}: {
  stars: StarTier;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const theme = RARITY_THEMES[stars];
  const sizeClass =
    size === "xs" ? "h-2.5 w-2.5" : size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

  return (
    <div className={cn("inline-flex items-center gap-0.5", theme.badgeText, className)}>
      {Array.from({ length: stars }).map((_, i) => (
        <Star key={i} className={cn(sizeClass, "fill-current drop-shadow")} />
      ))}
    </div>
  );
}

export function RemainingStarCounter({
  remaining,
  className,
}: {
  remaining: Record<StarTier, number>;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {([5, 4, 3, 2] as StarTier[]).map((tier) => {
        const left = remaining[tier];
        const total = REQUIRED_STAR_QUOTA[tier];
        const theme = RARITY_THEMES[tier];
        const exhausted = left === 0;
        return (
          <div
            key={tier}
            title={`${theme.label}：剩余 ${left} / ${total}`}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-semibold transition-all tabular-nums sm:px-2 sm:py-1 sm:text-xs",
              exhausted
                ? "border-white/5 bg-slate-900/40 text-slate-600 line-through"
                : cn(theme.badgeBg, theme.badgeText)
            )}
          >
            {tier === 5 && !exhausted && (
              <Crown className="h-3 w-3 fill-amber-300 text-amber-200 animate-pulse" />
            )}
            <span>{tier}★</span>
            <span className="font-mono text-[11px] opacity-90">
              {left}/{total}
            </span>
          </div>
        );
      })}
    </div>
  );
}
