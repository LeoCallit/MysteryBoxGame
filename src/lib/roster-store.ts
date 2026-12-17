import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";
import { GameApiError } from "@/lib/server-store";
import type { PlayerInput, RosterPlayer, StarTier } from "@/types/game";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_ROSTER_FILE = path.join(LOCAL_DATA_DIR, "roster.json");

const globalForRoster = globalThis as unknown as {
  __ZBA_LOCAL_ROSTER__?: RosterPlayer[];
};

function getLocalRoster(): RosterPlayer[] {
  if (!globalForRoster.__ZBA_LOCAL_ROSTER__) {
    let list: RosterPlayer[] = [];
    try {
      if (fs.existsSync(LOCAL_ROSTER_FILE)) {
        const raw = fs.readFileSync(LOCAL_ROSTER_FILE, "utf8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed as RosterPlayer[];
        }
      }
    } catch {
      list = [];
    }
    globalForRoster.__ZBA_LOCAL_ROSTER__ = list;
  }
  return globalForRoster.__ZBA_LOCAL_ROSTER__;
}

function persistLocalRoster(list: RosterPlayer[]) {
  globalForRoster.__ZBA_LOCAL_ROSTER__ = list;
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LOCAL_ROSTER_FILE, JSON.stringify(list, null, 2), "utf8");
  } catch {
    // ignore on read-only FS
  }
}

interface DbRosterRow {
  id: string;
  name: string;
  stars: StarTier;
  position: string;
  jersey_number: string;
  avatar_url: string;
  bio: string;
  created_at: string;
  updated_at: string;
}

function mapRosterRow(row: DbRosterRow): RosterPlayer {
  return {
    id: row.id,
    name: row.name,
    stars: row.stars,
    position: row.position,
    jerseyNumber: row.jersey_number,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sanitizePlayerInput(input: Partial<PlayerInput>): PlayerInput {
  const name = String(input.name || "").trim().slice(0, 32);
  if (!name) {
    throw new GameApiError("球员姓名不能为空", 400);
  }
  const starNum = Number(input.stars);
  if (starNum !== 2 && starNum !== 3 && starNum !== 4 && starNum !== 5) {
    throw new GameApiError("星级必须为 2、3、4 或 5", 400);
  }
  return {
    name,
    stars: starNum as StarTier,
    position: String(input.position || "全能").trim().slice(0, 12) || "全能",
    jerseyNumber: String(input.jerseyNumber || "")
      .replace(/^#/, "")
      .trim()
      .slice(0, 4),
    avatarUrl: String(input.avatarUrl || "").trim().slice(0, 500),
    bio: String(input.bio || "").trim().slice(0, 80),
  };
}

function sortRoster(list: RosterPlayer[]): RosterPlayer[] {
  return [...list].sort(
    (a, b) =>
      b.stars - a.stars ||
      a.name.localeCompare(b.name, "zh-CN")
  );
}

export async function listRosterPlayers(): Promise<{
  mode: "supabase" | "local";
  players: RosterPlayer[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      mode: "local",
      players: sortRoster(getLocalRoster()),
    };
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("roster_players")
    .select("*")
    .order("stars", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    throw new GameApiError(`读取球员库失败: ${error.message}`, 500);
  }

  return {
    mode: "supabase",
    players: (data as DbRosterRow[] | null)?.map(mapRosterRow) || [],
  };
}

export async function createRosterPlayer(
  input: Partial<PlayerInput>
): Promise<RosterPlayer> {
  const clean = sanitizePlayerInput(input);
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const list = getLocalRoster();
    const created: RosterPlayer = {
      id: crypto.randomUUID(),
      ...clean,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    persistLocalRoster([...list, created]);
    return created;
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("roster_players")
    .insert({
      name: clean.name,
      stars: clean.stars,
      position: clean.position,
      jersey_number: clean.jerseyNumber,
      avatar_url: clean.avatarUrl,
      bio: clean.bio,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new GameApiError(`新增球员失败: ${error?.message || "未知错误"}`, 500);
  }

  return mapRosterRow(data as DbRosterRow);
}

export async function updateRosterPlayer(
  id: string,
  input: Partial<PlayerInput>
): Promise<RosterPlayer> {
  const clean = sanitizePlayerInput(input);
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const list = getLocalRoster();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new GameApiError("未找到该球员", 404);
    }
    const updated: RosterPlayer = {
      ...list[idx],
      ...clean,
      updatedAt: nowIso,
    };
    const next = [...list];
    next[idx] = updated;
    persistLocalRoster(next);
    return updated;
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("roster_players")
    .update({
      name: clean.name,
      stars: clean.stars,
      position: clean.position,
      jersey_number: clean.jerseyNumber,
      avatar_url: clean.avatarUrl,
      bio: clean.bio,
      updated_at: nowIso,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new GameApiError(`更新球员失败: ${error.message}`, 500);
  }
  if (!data) {
    throw new GameApiError("未找到该球员", 404);
  }

  return mapRosterRow(data as DbRosterRow);
}

export async function deleteRosterPlayer(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const list = getLocalRoster();
    const next = list.filter((p) => p.id !== id);
    if (next.length === list.length) {
      throw new GameApiError("未找到该球员", 404);
    }
    persistLocalRoster(next);
    return;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb.from("roster_players").delete().eq("id", id);
  if (error) {
    throw new GameApiError(`删除球员失败: ${error.message}`, 500);
  }
}

export async function bulkImportRosterPlayers(
  inputs: Partial<PlayerInput>[],
  dedupeByName = true
): Promise<{ inserted: number; updated: number; total: number }> {
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new GameApiError("导入名单不能为空", 400);
  }
  if (inputs.length > 200) {
    throw new GameApiError("单次最多导入 200 名球员", 400);
  }

  const cleaned = inputs.map((item) => sanitizePlayerInput(item));
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const list = [...getLocalRoster()];
    let inserted = 0;
    let updated = 0;

    for (const item of cleaned) {
      const existingIdx = dedupeByName
        ? list.findIndex((p) => p.name.toLowerCase() === item.name.toLowerCase())
        : -1;
      if (existingIdx >= 0) {
        list[existingIdx] = {
          ...list[existingIdx],
          ...item,
          updatedAt: nowIso,
        };
        updated += 1;
      } else {
        list.push({
          id: crypto.randomUUID(),
          ...item,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        inserted += 1;
      }
    }

    persistLocalRoster(list);
    return { inserted, updated, total: list.length };
  }

  const sb = getSupabaseAdmin();
  const { data: existingRows, error: readErr } = await sb
    .from("roster_players")
    .select("id, name");

  if (readErr) {
    throw new GameApiError(`读取现有球员库失败: ${readErr.message}`, 500);
  }

  const existingByName = new Map<string, string>();
  for (const row of existingRows || []) {
    existingByName.set(String(row.name).trim().toLowerCase(), String(row.id));
  }

  const toInsert: {
    name: string;
    stars: StarTier;
    position: string;
    jersey_number: string;
    avatar_url: string;
    bio: string;
  }[] = [];

  let updated = 0;
  for (const item of cleaned) {
    const key = item.name.toLowerCase();
    const existingId = dedupeByName ? existingByName.get(key) : undefined;
    if (existingId) {
      const { error: updErr } = await sb
        .from("roster_players")
        .update({
          stars: item.stars,
          position: item.position,
          jersey_number: item.jerseyNumber,
          avatar_url: item.avatarUrl,
          bio: item.bio,
          updated_at: nowIso,
        })
        .eq("id", existingId);
      if (updErr) {
        throw new GameApiError(`更新球员 ${item.name} 失败: ${updErr.message}`, 500);
      }
      updated += 1;
    } else {
      toInsert.push({
        name: item.name,
        stars: item.stars,
        position: item.position,
        jersey_number: item.jerseyNumber,
        avatar_url: item.avatarUrl,
        bio: item.bio,
      });
      if (dedupeByName) {
        existingByName.set(key, "pending");
      }
    }
  }

  if (toInsert.length > 0) {
    const { error: insErr } = await sb.from("roster_players").insert(toInsert);
    if (insErr) {
      throw new GameApiError(`批量写入球员库失败: ${insErr.message}`, 500);
    }
  }

  const { count } = await sb
    .from("roster_players")
    .select("id", { count: "exact", head: true });

  return {
    inserted: toInsert.length,
    updated,
    total: count ?? (existingRows?.length || 0) + toInsert.length,
  };
}
