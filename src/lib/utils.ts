import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DraftMode, PickPublic, RoomPublic, StarTier, TeamSide } from "@/types/game";
import { REQUIRED_STAR_QUOTA } from "@/types/game";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTurnForPick(
  firstTeam: TeamSide,
  draftMode: DraftMode,
  pickNo: number
): TeamSide {
  const secondTeam: TeamSide = firstTeam === "A" ? "B" : "A";
  if (draftMode === "alternate") {
    return pickNo % 2 === 1 ? firstTeam : secondTeam;
  }
  // Snake draft: (1:A, 2:B), (3:B, 4:A), (5:A, 6:B), ...
  const pairIndex = Math.floor((pickNo - 1) / 2);
  const posInPair = (pickNo - 1) % 2;
  if (pairIndex % 2 === 0) {
    return posInPair === 0 ? firstTeam : secondTeam;
  }
  return posInPair === 0 ? secondTeam : firstTeam;
}

export function computeRemainingStars(picks: PickPublic[]): Record<StarTier, number> {
  const remaining: Record<StarTier, number> = { ...REQUIRED_STAR_QUOTA };
  for (const pick of picks) {
    const s = pick.player.stars;
    if (remaining[s] > 0) {
      remaining[s] -= 1;
    }
  }
  return remaining;
}

export function computeTeamStats(picks: PickPublic[], team: TeamSide) {
  const teamPicks = picks
    .filter((p) => p.team === team)
    .sort((a, b) => b.player.stars - a.player.stars || a.pickOrder - b.pickOrder);

  const totalStars = teamPicks.reduce((sum, p) => sum + p.player.stars, 0);
  const starBreakdown: Record<StarTier, number> = { 5: 0, 4: 0, 3: 0, 2: 0 };
  for (const p of teamPicks) {
    starBreakdown[p.player.stars] += 1;
  }

  return {
    picks: teamPicks,
    count: teamPicks.length,
    totalStars,
    avgStars: teamPicks.length > 0 ? (totalStars / teamPicks.length).toFixed(2) : "0.00",
    starBreakdown,
  };
}

export function formatWeChatReport(room: RoomPublic, picks: PickPublic[]): string {
  const teamA = computeTeamStats(picks, "A");
  const teamB = computeTeamStats(picks, "B");

  const formatList = (list: PickPublic[]) =>
    list
      .map(
        (p, idx) =>
          `${idx + 1}. ${"★".repeat(p.player.stars)} ${p.player.name}` +
          (p.player.position ? ` [${p.player.position}]` : "") +
          (p.player.jerseyNumber ? ` #${p.player.jerseyNumber}` : "")
      )
      .join("\n");

  const lines = [
    `🏀 【${room.title}】盲盒选人分队战报`,
    `房间码：${room.code} ｜ 赛制：${room.draftMode === "snake" ? "蛇形选秀" : "标准交替"}`,
    `━━━━━━━━━━━━━━━━━━`,
    `🔴 ${room.teamAName}（队长：${room.captainAName || "红队队长"}）`,
    `总星级：${teamA.totalStars}★（5★×${teamA.starBreakdown[5]} · 4★×${teamA.starBreakdown[4]} · 3★×${teamA.starBreakdown[3]} · 2★×${teamA.starBreakdown[2]}）`,
    formatList(teamA.picks),
    ``,
    `🔵 ${room.teamBName}（队长：${room.captainBName || "蓝队队长"}）`,
    `总星级：${teamB.totalStars}★（5★×${teamB.starBreakdown[5]} · 4★×${teamB.starBreakdown[4]} · 3★×${teamB.starBreakdown[3]} · 2★×${teamB.starBreakdown[2]}）`,
    formatList(teamB.picks),
    `━━━━━━━━━━━━━━━━━━`,
    `🔥 阵容已锁定，球场见真章！`,
  ];

  return lines.join("\n");
}

export function getRoomTokenStorageKey(code: string) {
  return `zba_mystery_box_tokens_${code.toUpperCase()}`;
}

export interface StoredRoomTokens {
  hostToken?: string;
  captainAToken?: string;
  captainBToken?: string;
}

export function loadRoomTokens(code: string): StoredRoomTokens {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(getRoomTokenStorageKey(code));
    if (!raw) return {};
    return JSON.parse(raw) as StoredRoomTokens;
  } catch {
    return {};
  }
}

export function saveRoomTokens(code: string, patch: Partial<StoredRoomTokens>) {
  if (typeof window === "undefined") return;
  try {
    const current = loadRoomTokens(code);
    const next = { ...current, ...patch };
    window.localStorage.setItem(getRoomTokenStorageKey(code), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}
