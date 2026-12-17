export type StarTier = 2 | 3 | 4 | 5;
export type TeamSide = "A" | "B";
export type DraftMode = "alternate" | "snake";
export type RoomStatus = "lobby" | "playing" | "finished";
export type PositionCode = "PG" | "SG" | "SF" | "PF" | "C" | "全能";

export interface PlayerInput {
  id?: string;
  name: string;
  stars: StarTier;
  position: string;
  jerseyNumber: string;
  avatarUrl: string;
  bio: string;
}

export interface PlayerPublic {
  id: string;
  name: string;
  stars: StarTier;
  position: string;
  jerseyNumber: string;
  avatarUrl: string;
  bio: string;
}

export interface RosterPlayer extends PlayerPublic {
  createdAt: string;
  updatedAt: string;
}

export interface PickPublic {
  id: string;
  boxIndex: number; // 1..20
  team: TeamSide;
  pickOrder: number; // 1..20
  pickedAt: string;
  player: PlayerPublic;
}

export interface RoomPublic {
  id: string;
  code: string;
  title: string;
  status: RoomStatus;
  draftMode: DraftMode;
  turnSeconds: number;
  showPoolPreview: boolean;
  teamAName: string;
  teamBName: string;
  captainAName: string | null;
  captainBName: string | null;
  captainAReady: boolean;
  captainBReady: boolean;
  firstTeam: TeamSide | null;
  currentTurn: TeamSide | null;
  currentPickNo: number; // 1..20 (21 when finished)
  turnDeadlineAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  roundNumber: number;
  hasPasscode: boolean;
  createdAt: string;
}

export interface RoomStatePayload {
  mode: "supabase" | "local";
  room: RoomPublic;
  picks: PickPublic[];
  /** Only provided when room.showPoolPreview is true, or when game is finished. Always sorted by star/name, never by boxIndex! */
  poolPlayers: PlayerPublic[] | null;
  /** Always safe: total & remaining counts per star tier */
  remainingStars: Record<StarTier, number>;
  onlineCount?: number;
}

export interface LiveReaction {
  id: string;
  kind: "emoji" | "danmaku";
  content: string;
  sender: string;
  createdAt: number;
}

export const REQUIRED_STAR_QUOTA: Record<StarTier, number> = {
  5: 4,
  4: 4,
  3: 8,
  2: 4,
};

export const TOTAL_BOX_COUNT = 20;

export interface RarityTheme {
  stars: StarTier;
  label: string;
  shortLabel: string;
  englishTag: string;
  accentHex: string;
  secondaryHex: string;
  badgeBg: string;
  badgeText: string;
  cardBorder: string;
  cardBg: string;
  glowShadow: string;
}

export const RARITY_THEMES: Record<StarTier, RarityTheme> = {
  5: {
    stars: 5,
    label: "5星 · 传奇巨星",
    shortLabel: "5★ 传奇",
    englishTag: "MYTHIC PRIZM",
    accentHex: "#F59E0B",
    secondaryHex: "#FEF08A",
    badgeBg: "bg-gradient-to-r from-amber-500/25 via-yellow-300/25 to-amber-500/25 border-amber-400/70",
    badgeText: "text-amber-300",
    cardBorder: "border-amber-400/80",
    cardBg: "from-[#2A1D06] via-[#15110A] to-[#0C0B10]",
    glowShadow: "shadow-[0_0_32px_rgba(245,158,11,0.45)]",
  },
  4: {
    stars: 4,
    label: "4星 · 全明星主力",
    shortLabel: "4★ 全明星",
    englishTag: "ALL-STAR FOIL",
    accentHex: "#A855F7",
    secondaryHex: "#E9D5FF",
    badgeBg: "bg-purple-500/20 border-purple-400/60",
    badgeText: "text-purple-300",
    cardBorder: "border-purple-400/70",
    cardBg: "from-[#1F1035] via-[#120D22] to-[#0B0D18]",
    glowShadow: "shadow-[0_0_24px_rgba(168,85,247,0.38)]",
  },
  3: {
    stars: 3,
    label: "3星 · 实力轮换",
    shortLabel: "3★ 主力",
    englishTag: "PRO EDITION",
    accentHex: "#38BDF8",
    secondaryHex: "#BAE6FD",
    badgeBg: "bg-sky-500/15 border-sky-400/50",
    badgeText: "text-sky-300",
    cardBorder: "border-sky-400/60",
    cardBg: "from-[#0C2135] via-[#0B1524] to-[#0A0E19]",
    glowShadow: "shadow-[0_0_18px_rgba(56,189,248,0.28)]",
  },
  2: {
    stars: 2,
    label: "2星 · 潜力奇兵",
    shortLabel: "2★ 奇兵",
    englishTag: "ROOKIE SPARK",
    accentHex: "#34D399",
    secondaryHex: "#A7F3D0",
    badgeBg: "bg-emerald-500/15 border-emerald-400/45",
    badgeText: "text-emerald-300",
    cardBorder: "border-emerald-400/50",
    cardBg: "from-[#0A221D] via-[#0B161A] to-[#0A0E17]",
    glowShadow: "shadow-[0_0_14px_rgba(52,211,153,0.22)]",
  },
};

export function validatePlayerPool(players: PlayerInput[]): {
  valid: boolean;
  counts: Record<StarTier, number>;
  errors: string[];
} {
  const counts: Record<StarTier, number> = { 5: 0, 4: 0, 3: 0, 2: 0 };
  const errors: string[] = [];

  if (players.length !== TOTAL_BOX_COUNT) {
    errors.push(`需要刚好 ${TOTAL_BOX_COUNT} 名球员，当前为 ${players.length} 名`);
  }

  players.forEach((p, idx) => {
    if (!p.name || !p.name.trim()) {
      errors.push(`第 ${idx + 1} 名球员姓名为空`);
    }
    if (p.stars === 5 || p.stars === 4 || p.stars === 3 || p.stars === 2) {
      counts[p.stars] += 1;
    } else {
      errors.push(`第 ${idx + 1} 名球员星级无效（仅支持 2~5 星）`);
    }
  });

  ([5, 4, 3, 2] as StarTier[]).forEach((tier) => {
    if (counts[tier] !== REQUIRED_STAR_QUOTA[tier]) {
      errors.push(`${tier}星球员需要 ${REQUIRED_STAR_QUOTA[tier]} 名，当前为 ${counts[tier]} 名`);
    }
  });

  return {
    valid: errors.length === 0,
    counts,
    errors,
  };
}
