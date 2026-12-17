import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";
import { computeRemainingStars, getTurnForPick } from "@/lib/utils";
import {
  TOTAL_BOX_COUNT,
  validatePlayerPool,
  type DraftMode,
  type LiveReaction,
  type PickPublic,
  type PlayerInput,
  type PlayerPublic,
  type RoomPublic,
  type RoomStatePayload,
  type StarTier,
  type TeamSide,
} from "@/types/game";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

function generateToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class GameApiError extends Error {
  public readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface CreateRoomParams {
  title: string;
  teamAName: string;
  teamBName: string;
  draftMode: DraftMode;
  turnSeconds: number;
  showPoolPreview: boolean;
  joinPasscode?: string;
  players: PlayerInput[];
}

export interface CreateRoomResult {
  room: RoomPublic;
  hostToken: string;
  mode: "supabase" | "local";
}

export interface ClaimCaptainParams {
  team: TeamSide;
  captainName: string;
  passcode?: string;
  existingToken?: string;
  hostToken?: string;
}

export interface ClaimCaptainResult {
  team: TeamSide;
  captainToken: string;
  captainName: string;
}

export interface ReadyOrStartParams {
  action: "toggle_ready" | "host_start" | "local_dual_seat";
  team?: TeamSide;
  token?: string;
  hostToken?: string;
  firstTeam?: TeamSide | "random";
}

export interface PickBoxParams {
  boxIndex?: number;
  token?: string;
  autoTimeout?: boolean;
}

// ============================================================================
// 本地演示模式持久化存储（未配置 Supabase 环境变量时自动启用）
// ============================================================================
interface LocalRoomRecord {
  room: RoomPublic;
  secrets: {
    hostToken: string;
    captainAToken: string | null;
    captainBToken: string | null;
    joinPasscode: string | null;
  };
  players: (PlayerPublic & { sortIndex: number })[];
  /** 绝密盲盒映射：boxIndex (1..20) -> playerId，绝不随 GET /api/rooms/[code] 下发 */
  boxes: Record<number, string>;
  picks: PickPublic[];
}

interface LocalLiveRoomState {
  reactions: LiveReaction[];
  heartbeats: Record<string, number>;
}

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_STORE_FILE = path.join(LOCAL_DATA_DIR, "rooms.json");

const globalForStore = globalThis as unknown as {
  __ZBA_LOCAL_ROOMS__?: Map<string, LocalRoomRecord>;
  __ZBA_LOCAL_LIVE__?: Map<string, LocalLiveRoomState>;
};

function getLocalRoomsMap(): Map<string, LocalRoomRecord> {
  if (!globalForStore.__ZBA_LOCAL_ROOMS__) {
    const map = new Map<string, LocalRoomRecord>();
    try {
      if (fs.existsSync(LOCAL_STORE_FILE)) {
        const raw = fs.readFileSync(LOCAL_STORE_FILE, "utf8");
        const parsed = JSON.parse(raw) as Record<string, LocalRoomRecord>;
        for (const [k, v] of Object.entries(parsed)) {
          map.set(k.toUpperCase(), v);
        }
      }
    } catch {
      // ignore corrupt local file
    }
    globalForStore.__ZBA_LOCAL_ROOMS__ = map;
  }
  return globalForStore.__ZBA_LOCAL_ROOMS__;
}

function persistLocalRoomsMap(map: Map<string, LocalRoomRecord>) {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    const obj: Record<string, LocalRoomRecord> = {};
    for (const [k, v] of map.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(LOCAL_STORE_FILE, JSON.stringify(obj, null, 2), "utf8");
  } catch {
    // fallback to in-memory only on read-only FS
  }
}

function getLocalLiveState(code: string): LocalLiveRoomState {
  if (!globalForStore.__ZBA_LOCAL_LIVE__) {
    globalForStore.__ZBA_LOCAL_LIVE__ = new Map();
  }
  const key = code.toUpperCase();
  let state = globalForStore.__ZBA_LOCAL_LIVE__.get(key);
  if (!state) {
    state = { reactions: [], heartbeats: {} };
    globalForStore.__ZBA_LOCAL_LIVE__.set(key, state);
  }
  return state;
}

export function recordLocalHeartbeat(code: string, clientId: string): number {
  const live = getLocalLiveState(code);
  const now = Date.now();
  if (clientId) {
    live.heartbeats[clientId] = now;
  }
  // Prune stale viewers (> 15s)
  for (const [cid, ts] of Object.entries(live.heartbeats)) {
    if (now - ts > 15_000) {
      delete live.heartbeats[cid];
    }
  }
  return Math.max(1, Object.keys(live.heartbeats).length);
}

export function pushLocalReaction(
  code: string,
  reaction: Omit<LiveReaction, "id" | "createdAt">
): LiveReaction {
  const live = getLocalLiveState(code);
  const item: LiveReaction = {
    id: crypto.randomUUID(),
    kind: reaction.kind,
    content: reaction.content.slice(0, 48),
    sender: reaction.sender.slice(0, 16) || "观众",
    createdAt: Date.now(),
  };
  live.reactions.push(item);
  if (live.reactions.length > 60) {
    live.reactions = live.reactions.slice(-60);
  }
  return item;
}

export function getLocalReactions(code: string, since = 0): LiveReaction[] {
  const live = getLocalLiveState(code);
  return live.reactions.filter((r) => r.createdAt > since);
}

// ============================================================================
// Supabase 数据映射工具
// ============================================================================
interface DbRoomRow {
  id: string;
  code: string;
  title: string;
  status: "lobby" | "playing" | "finished";
  draft_mode: DraftMode;
  turn_seconds: number;
  show_pool_preview: boolean;
  team_a_name: string;
  team_b_name: string;
  captain_a_name: string | null;
  captain_b_name: string | null;
  captain_a_ready: boolean;
  captain_b_ready: boolean;
  first_team: TeamSide | null;
  current_turn: TeamSide | null;
  current_pick_no: number;
  turn_deadline_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  round_number: number;
  has_passcode: boolean;
  created_at: string;
}

interface DbPlayerRow {
  id: string;
  room_id: string;
  sort_index: number;
  name: string;
  stars: StarTier;
  position: string;
  jersey_number: string;
  avatar_url: string;
  bio: string;
}

interface DbPickRow {
  id: string;
  room_id: string;
  box_index: number;
  player_id: string;
  team: TeamSide;
  pick_order: number;
  picked_at: string;
}

function mapRoomRow(row: DbRoomRow): RoomPublic {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    status: row.status,
    draftMode: row.draft_mode,
    turnSeconds: row.turn_seconds,
    showPoolPreview: row.show_pool_preview,
    teamAName: row.team_a_name,
    teamBName: row.team_b_name,
    captainAName: row.captain_a_name,
    captainBName: row.captain_b_name,
    captainAReady: row.captain_a_ready,
    captainBReady: row.captain_b_ready,
    firstTeam: row.first_team,
    currentTurn: row.current_turn,
    currentPickNo: row.current_pick_no,
    turnDeadlineAt: row.turn_deadline_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    roundNumber: row.round_number,
    hasPasscode: row.has_passcode,
    createdAt: row.created_at,
  };
}

function mapPlayerRow(row: DbPlayerRow): PlayerPublic {
  return {
    id: row.id,
    name: row.name,
    stars: row.stars,
    position: row.position,
    jerseyNumber: row.jersey_number,
    avatarUrl: row.avatar_url,
    bio: row.bio,
  };
}

// ============================================================================
// 核心业务接口（自动分流 Supabase 与 Local Demo Mode）
// ============================================================================
export async function createRoom(params: CreateRoomParams): Promise<CreateRoomResult> {
  const title = params.title.trim() || "ZBA 篮球盲盒选秀夜";
  const teamAName = params.teamAName.trim() || "炽焰红队";
  const teamBName = params.teamBName.trim() || "雷霆蓝队";
  const draftMode: DraftMode = params.draftMode === "snake" ? "snake" : "alternate";
  const turnSeconds = Math.max(0, Math.min(300, Math.floor(Number(params.turnSeconds) || 0)));
  const showPoolPreview = Boolean(params.showPoolPreview);
  const joinPasscode = params.joinPasscode?.trim() || null;

  const normalizedPlayers: PlayerInput[] = (params.players || []).map((p) => ({
    name: String(p.name || "").trim().slice(0, 32),
    stars: Number(p.stars) as StarTier,
    position: String(p.position || "全能").trim().slice(0, 12) || "全能",
    jerseyNumber: String(p.jerseyNumber || "").replace(/^#/, "").trim().slice(0, 4),
    avatarUrl: String(p.avatarUrl || "").trim().slice(0, 500),
    bio: String(p.bio || "").trim().slice(0, 80),
  }));

  const validation = validatePlayerPool(normalizedPlayers);
  if (!validation.valid) {
    throw new GameApiError(validation.errors[0] || "球员名单不符合 4-4-8-4 规则", 400);
  }

  const hostToken = generateToken();

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    let code = generateRoomCode();
    while (map.has(code)) {
      code = generateRoomCode();
    }

    const roomId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const room: RoomPublic = {
      id: roomId,
      code,
      title,
      status: "lobby",
      draftMode,
      turnSeconds,
      showPoolPreview,
      teamAName,
      teamBName,
      captainAName: null,
      captainBName: null,
      captainAReady: false,
      captainBReady: false,
      firstTeam: null,
      currentTurn: null,
      currentPickNo: 1,
      turnDeadlineAt: null,
      startedAt: null,
      finishedAt: null,
      roundNumber: 1,
      hasPasscode: Boolean(joinPasscode),
      createdAt: nowIso,
    };

    const players = normalizedPlayers.map((p, idx) => ({
      id: crypto.randomUUID(),
      sortIndex: idx,
      name: p.name,
      stars: p.stars,
      position: p.position,
      jerseyNumber: p.jerseyNumber,
      avatarUrl: p.avatarUrl,
      bio: p.bio,
    }));

    map.set(code, {
      room,
      secrets: {
        hostToken,
        captainAToken: null,
        captainBToken: null,
        joinPasscode,
      },
      players,
      boxes: {},
      picks: [],
    });
    persistLocalRoomsMap(map);

    return { room, hostToken, mode: "local" };
  }

  // Supabase 生产模式
  const sb = getSupabaseAdmin();
  let code = generateRoomCode();
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data: existing } = await sb
      .from("rooms")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (!existing) break;
    code = generateRoomCode();
  }

  const { data: roomRow, error: roomErr } = await sb
    .from("rooms")
    .insert({
      code,
      title,
      status: "lobby",
      draft_mode: draftMode,
      turn_seconds: turnSeconds,
      show_pool_preview: showPoolPreview,
      team_a_name: teamAName,
      team_b_name: teamBName,
      has_passcode: Boolean(joinPasscode),
    })
    .select("*")
    .single();

  if (roomErr || !roomRow) {
    throw new GameApiError(`创建房间失败: ${roomErr?.message || "未知错误"}`, 500);
  }

  const { error: secretErr } = await sb.from("room_secrets").insert({
    room_id: roomRow.id,
    host_token: hostToken,
    join_passcode: joinPasscode,
  });

  if (secretErr) {
    await sb.from("rooms").delete().eq("id", roomRow.id);
    throw new GameApiError(`写入房间密钥失败: ${secretErr.message}`, 500);
  }

  const playerRows = normalizedPlayers.map((p, idx) => ({
    room_id: roomRow.id,
    sort_index: idx,
    name: p.name,
    stars: p.stars,
    position: p.position,
    jersey_number: p.jerseyNumber,
    avatar_url: p.avatarUrl,
    bio: p.bio,
  }));

  const { error: playersErr } = await sb.from("room_players").insert(playerRows);
  if (playersErr) {
    await sb.from("rooms").delete().eq("id", roomRow.id);
    throw new GameApiError(`写入20人名单失败: ${playersErr.message}`, 500);
  }

  return {
    room: mapRoomRow(roomRow as DbRoomRow),
    hostToken,
    mode: "supabase",
  };
}

export async function getRoomState(
  rawCode: string,
  clientId?: string
): Promise<RoomStatePayload> {
  const code = rawCode.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    const record = map.get(code);
    if (!record) {
      throw new GameApiError("房间不存在或已过期，请核对 6 位房间码", 404);
    }

    const onlineCount = recordLocalHeartbeat(code, clientId || "");
    const sortedPool = [...record.players]
      .sort((a, b) => b.stars - a.stars || a.sortIndex - b.sortIndex)
      .map(({ sortIndex: _s, ...rest }) => rest);

    return {
      mode: "local",
      room: record.room,
      picks: [...record.picks].sort((a, b) => a.pickOrder - b.pickOrder),
      poolPlayers:
        record.room.showPoolPreview || record.room.status === "finished"
          ? sortedPool
          : null,
      remainingStars: computeRemainingStars(record.picks),
      onlineCount,
    };
  }

  const sb = getSupabaseAdmin();
  const { data: roomRow, error: roomErr } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (roomErr) {
    throw new GameApiError(`读取房间失败: ${roomErr.message}`, 500);
  }
  if (!roomRow) {
    throw new GameApiError("房间不存在，请核对 6 位房间码", 404);
  }

  const room = mapRoomRow(roomRow as DbRoomRow);

  const [{ data: playersData, error: pErr }, { data: picksData, error: pkErr }] =
    await Promise.all([
      sb
        .from("room_players")
        .select("*")
        .eq("room_id", room.id)
        .order("stars", { ascending: false })
        .order("sort_index", { ascending: true }),
      sb
        .from("room_picks")
        .select("*")
        .eq("room_id", room.id)
        .order("pick_order", { ascending: true }),
    ]);

  if (pErr || pkErr) {
    throw new GameApiError(
      `读取对局数据失败: ${pErr?.message || pkErr?.message}`,
      500
    );
  }

  const playerMap = new Map<string, PlayerPublic>();
  const allPlayers = (playersData as DbPlayerRow[] || []).map((row) => {
    const mapped = mapPlayerRow(row);
    playerMap.set(mapped.id, mapped);
    return mapped;
  });

  const picks: PickPublic[] = (picksData as DbPickRow[] || [])
    .map((pk) => {
      const player = playerMap.get(pk.player_id);
      if (!player) return null;
      return {
        id: pk.id,
        boxIndex: pk.box_index,
        team: pk.team,
        pickOrder: pk.pick_order,
        pickedAt: pk.picked_at,
        player,
      };
    })
    .filter((item): item is PickPublic => item !== null);

  return {
    mode: "supabase",
    room,
    picks,
    poolPlayers:
      room.showPoolPreview || room.status === "finished" ? allPlayers : null,
    remainingStars: computeRemainingStars(picks),
  };
}

export async function claimCaptainSeat(
  rawCode: string,
  params: ClaimCaptainParams
): Promise<ClaimCaptainResult> {
  const code = rawCode.trim().toUpperCase();
  const team: TeamSide = params.team === "B" ? "B" : "A";
  const captainName = params.captainName.trim().slice(0, 20);
  if (!captainName) {
    throw new GameApiError("请输入队长昵称", 400);
  }

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    const record = map.get(code);
    if (!record) throw new GameApiError("房间不存在", 404);

    const existingSeatToken =
      team === "A" ? record.secrets.captainAToken : record.secrets.captainBToken;
    const isReclaimingOwn =
      Boolean(existingSeatToken) && params.existingToken === existingSeatToken;
    const isHostOverride =
      Boolean(params.hostToken) && params.hostToken === record.secrets.hostToken;

    if (existingSeatToken && !isReclaimingOwn && !isHostOverride) {
      throw new GameApiError(
        `${team === "A" ? record.room.teamAName : record.room.teamBName} 队长席位已被认领`,
        409
      );
    }

    if (
      !isReclaimingOwn &&
      !isHostOverride &&
      record.secrets.joinPasscode &&
      params.passcode?.trim() !== record.secrets.joinPasscode
    ) {
      throw new GameApiError("队长入座口令不正确", 403);
    }

    const token = isReclaimingOwn && existingSeatToken ? existingSeatToken : generateToken();
    if (team === "A") {
      record.secrets.captainAToken = token;
      record.room.captainAName = captainName;
    } else {
      record.secrets.captainBToken = token;
      record.room.captainBName = captainName;
    }
    persistLocalRoomsMap(map);

    return { team, captainToken: token, captainName };
  }

  const sb = getSupabaseAdmin();
  const { data: roomRow } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!roomRow) throw new GameApiError("房间不存在", 404);

  const { data: secretRow } = await sb
    .from("room_secrets")
    .select("*")
    .eq("room_id", roomRow.id)
    .single();
  if (!secretRow) throw new GameApiError("房间密钥缺失", 500);

  const existingSeatToken =
    team === "A" ? secretRow.captain_a_token : secretRow.captain_b_token;
  const isReclaimingOwn =
    Boolean(existingSeatToken) && params.existingToken === existingSeatToken;
  const isHostOverride =
    Boolean(params.hostToken) && params.hostToken === secretRow.host_token;

  if (existingSeatToken && !isReclaimingOwn && !isHostOverride) {
    throw new GameApiError(
      `${team === "A" ? roomRow.team_a_name : roomRow.team_b_name} 队长席位已被认领`,
      409
    );
  }

  if (
    !isReclaimingOwn &&
    !isHostOverride &&
    secretRow.join_passcode &&
    params.passcode?.trim() !== secretRow.join_passcode
  ) {
    throw new GameApiError("队长入座口令不正确", 403);
  }

  const token = isReclaimingOwn && existingSeatToken ? existingSeatToken : generateToken();

  const secretPatch =
    team === "A" ? { captain_a_token: token } : { captain_b_token: token };
  const roomPatch =
    team === "A"
      ? { captain_a_name: captainName, updated_at: new Date().toISOString() }
      : { captain_b_name: captainName, updated_at: new Date().toISOString() };

  const { error: secErr } = await sb
    .from("room_secrets")
    .update(secretPatch)
    .eq("room_id", roomRow.id);
  if (secErr) throw new GameApiError(`更新队长凭证失败: ${secErr.message}`, 500);

  const { error: rmErr } = await sb
    .from("rooms")
    .update(roomPatch)
    .eq("id", roomRow.id);
  if (rmErr) throw new GameApiError(`更新队长信息失败: ${rmErr.message}`, 500);

  return { team, captainToken: token, captainName };
}

export async function readyOrStartDraft(
  rawCode: string,
  params: ReadyOrStartParams
): Promise<{
  room: RoomPublic;
  started: boolean;
  captainAToken?: string;
  captainBToken?: string;
}> {
  const code = rawCode.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    const record = map.get(code);
    if (!record) throw new GameApiError("房间不存在", 404);
    if (record.room.status !== "lobby") {
      throw new GameApiError("比赛已经开始或已结束", 409);
    }

    // 同机投屏双人模式：房主一键认领双队长并立即开赛
    if (params.action === "local_dual_seat") {
      if (params.hostToken !== record.secrets.hostToken) {
        throw new GameApiError("仅房主可开启同机双人模式", 403);
      }
      const tokenA = record.secrets.captainAToken || generateToken();
      const tokenB = record.secrets.captainBToken || generateToken();
      record.secrets.captainAToken = tokenA;
      record.secrets.captainBToken = tokenB;
      record.room.captainAName = record.room.captainAName || `${record.room.teamAName}队长`;
      record.room.captainBName = record.room.captainBName || `${record.room.teamBName}队长`;
      record.room.captainAReady = true;
      record.room.captainBReady = true;

      startLocalDraft(record, params.firstTeam || "random");
      persistLocalRoomsMap(map);
      return {
        room: record.room,
        started: true,
        captainAToken: tokenA,
        captainBToken: tokenB,
      };
    }

    if (params.action === "toggle_ready") {
      const team = params.team;
      if (team !== "A" && team !== "B") {
        throw new GameApiError("缺少阵营标识", 400);
      }
      const expectedToken =
        team === "A" ? record.secrets.captainAToken : record.secrets.captainBToken;
      if (!expectedToken || params.token !== expectedToken) {
        throw new GameApiError("队长身份校验失败", 403);
      }
      if (team === "A") {
        record.room.captainAReady = !record.room.captainAReady;
      } else {
        record.room.captainBReady = !record.room.captainBReady;
      }

      let started = false;
      if (record.room.captainAReady && record.room.captainBReady) {
        startLocalDraft(record, "random");
        started = true;
      }
      persistLocalRoomsMap(map);
      return { room: record.room, started };
    }

    if (params.action === "host_start") {
      if (params.hostToken !== record.secrets.hostToken) {
        throw new GameApiError("仅房主可强制开启选秀", 403);
      }
      if (!record.secrets.captainAToken || !record.secrets.captainBToken) {
        throw new GameApiError("请等待红蓝两位队长都完成入座后再开局", 400);
      }
      record.room.captainAReady = true;
      record.room.captainBReady = true;
      startLocalDraft(record, params.firstTeam || "random");
      persistLocalRoomsMap(map);
      return { room: record.room, started: true };
    }

    throw new GameApiError("无效的操作类型", 400);
  }

  // Supabase 生产模式
  const sb = getSupabaseAdmin();
  const { data: roomRow } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!roomRow) throw new GameApiError("房间不存在", 404);
  if (roomRow.status !== "lobby") {
    throw new GameApiError("比赛已经开始或已结束", 409);
  }

  const { data: secretRow } = await sb
    .from("room_secrets")
    .select("*")
    .eq("room_id", roomRow.id)
    .single();
  if (!secretRow) throw new GameApiError("房间密钥缺失", 500);

  if (params.action === "local_dual_seat") {
    if (params.hostToken !== secretRow.host_token) {
      throw new GameApiError("仅房主可开启同机双人模式", 403);
    }
    const tokenA = secretRow.captain_a_token || generateToken();
    const tokenB = secretRow.captain_b_token || generateToken();

    await sb
      .from("room_secrets")
      .update({ captain_a_token: tokenA, captain_b_token: tokenB })
      .eq("room_id", roomRow.id);

    await sb
      .from("rooms")
      .update({
        captain_a_name: roomRow.captain_a_name || `${roomRow.team_a_name}队长`,
        captain_b_name: roomRow.captain_b_name || `${roomRow.team_b_name}队长`,
        captain_a_ready: true,
        captain_b_ready: true,
      })
      .eq("id", roomRow.id);

    const updated = await startSupabaseDraft(
      roomRow.id,
      roomRow.turn_seconds,
      params.firstTeam || "random"
    );
    return {
      room: updated,
      started: true,
      captainAToken: tokenA,
      captainBToken: tokenB,
    };
  }

  if (params.action === "toggle_ready") {
    const team = params.team;
    if (team !== "A" && team !== "B") {
      throw new GameApiError("缺少阵营标识", 400);
    }
    const expectedToken =
      team === "A" ? secretRow.captain_a_token : secretRow.captain_b_token;
    if (!expectedToken || params.token !== expectedToken) {
      throw new GameApiError("队长身份校验失败", 403);
    }

    const nextAReady = team === "A" ? !roomRow.captain_a_ready : roomRow.captain_a_ready;
    const nextBReady = team === "B" ? !roomRow.captain_b_ready : roomRow.captain_b_ready;

    const { data: toggledRow, error: tErr } = await sb
      .from("rooms")
      .update({
        captain_a_ready: nextAReady,
        captain_b_ready: nextBReady,
        updated_at: new Date().toISOString(),
      })
      .eq("id", roomRow.id)
      .select("*")
      .single();

    if (tErr || !toggledRow) {
      throw new GameApiError(`更新准备状态失败: ${tErr?.message}`, 500);
    }

    if (nextAReady && nextBReady) {
      const startedRoom = await startSupabaseDraft(
        roomRow.id,
        roomRow.turn_seconds,
        "random"
      );
      return { room: startedRoom, started: true };
    }

    return { room: mapRoomRow(toggledRow as DbRoomRow), started: false };
  }

  if (params.action === "host_start") {
    if (params.hostToken !== secretRow.host_token) {
      throw new GameApiError("仅房主可强制开启选秀", 403);
    }
    if (!secretRow.captain_a_token || !secretRow.captain_b_token) {
      throw new GameApiError("请等待红蓝两位队长都完成入座后再开局", 400);
    }
    await sb
      .from("rooms")
      .update({ captain_a_ready: true, captain_b_ready: true })
      .eq("id", roomRow.id);

    const startedRoom = await startSupabaseDraft(
      roomRow.id,
      roomRow.turn_seconds,
      params.firstTeam || "random"
    );
    return { room: startedRoom, started: true };
  }

  throw new GameApiError("无效的操作类型", 400);
}

function startLocalDraft(
  record: LocalRoomRecord,
  firstTeamChoice: TeamSide | "random"
) {
  const shuffled = cryptoShuffle(record.players);
  const boxes: Record<number, string> = {};
  shuffled.forEach((player, idx) => {
    boxes[idx + 1] = player.id;
  });

  const firstTeam: TeamSide =
    firstTeamChoice === "A" || firstTeamChoice === "B"
      ? firstTeamChoice
      : crypto.randomInt(0, 2) === 0
        ? "A"
        : "B";

  const now = Date.now();
  record.boxes = boxes;
  record.picks = [];
  record.room.status = "playing";
  record.room.firstTeam = firstTeam;
  record.room.currentTurn = firstTeam;
  record.room.currentPickNo = 1;
  record.room.startedAt = new Date(now).toISOString();
  record.room.finishedAt = null;
  // Give 3 extra seconds on pick #1 for coin flip ceremony
  record.room.turnDeadlineAt =
    record.room.turnSeconds > 0
      ? new Date(now + (record.room.turnSeconds + 3) * 1000).toISOString()
      : null;
}

async function startSupabaseDraft(
  roomId: string,
  turnSeconds: number,
  firstTeamChoice: TeamSide | "random"
): Promise<RoomPublic> {
  const sb = getSupabaseAdmin();
  const { data: playersData, error: pErr } = await sb
    .from("room_players")
    .select("id")
    .eq("room_id", roomId);

  if (pErr || !playersData || playersData.length !== TOTAL_BOX_COUNT) {
    throw new GameApiError("球员池数据不完整，无法洗牌开局", 500);
  }

  const shuffled = cryptoShuffle(playersData.map((p) => p.id as string));

  // Clear previous boxes/picks safely before inserting new shuffle
  await sb.from("room_picks").delete().eq("room_id", roomId);
  await sb.from("room_boxes").delete().eq("room_id", roomId);

  const boxRows = shuffled.map((playerId, idx) => ({
    room_id: roomId,
    box_index: idx + 1,
    player_id: playerId,
  }));

  const { error: boxErr } = await sb.from("room_boxes").insert(boxRows);
  if (boxErr) {
    throw new GameApiError(`洗牌封盒失败: ${boxErr.message}`, 500);
  }

  const firstTeam: TeamSide =
    firstTeamChoice === "A" || firstTeamChoice === "B"
      ? firstTeamChoice
      : crypto.randomInt(0, 2) === 0
        ? "A"
        : "B";

  const now = Date.now();
  const deadline =
    turnSeconds > 0
      ? new Date(now + (turnSeconds + 3) * 1000).toISOString()
      : null;

  const { data: updatedRoom, error: uErr } = await sb
    .from("rooms")
    .update({
      status: "playing",
      first_team: firstTeam,
      current_turn: firstTeam,
      current_pick_no: 1,
      started_at: new Date(now).toISOString(),
      finished_at: null,
      turn_deadline_at: deadline,
      updated_at: new Date(now).toISOString(),
    })
    .eq("id", roomId)
    .eq("status", "lobby")
    .select("*")
    .single();

  if (uErr || !updatedRoom) {
    throw new GameApiError(`启动比赛失败: ${uErr?.message || "状态冲突"}`, 409);
  }

  return mapRoomRow(updatedRoom as DbRoomRow);
}

export async function pickMysteryBox(
  rawCode: string,
  params: PickBoxParams
): Promise<{ pick: PickPublic; room: RoomPublic }> {
  const code = rawCode.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    const record = map.get(code);
    if (!record) throw new GameApiError("房间不存在", 404);
    if (record.room.status !== "playing" || !record.room.currentTurn || !record.room.firstTeam) {
      throw new GameApiError("当前不在拆盒阶段", 409);
    }

    const currentTurn = record.room.currentTurn;
    let targetBoxIndex = params.boxIndex;

    if (params.autoTimeout) {
      if (
        !record.room.turnDeadlineAt ||
        Date.now() < new Date(record.room.turnDeadlineAt).getTime()
      ) {
        throw new GameApiError("当前回合尚未超时", 400);
      }
      const openedSet = new Set(record.picks.map((p) => p.boxIndex));
      const remainingBoxes = Array.from({ length: TOTAL_BOX_COUNT }, (_, i) => i + 1).filter(
        (idx) => !openedSet.has(idx)
      );
      if (remainingBoxes.length === 0) {
        throw new GameApiError("所有盲盒已拆完", 409);
      }
      targetBoxIndex = remainingBoxes[crypto.randomInt(0, remainingBoxes.length)];
    } else {
      const expectedToken =
        currentTurn === "A"
          ? record.secrets.captainAToken
          : record.secrets.captainBToken;
      if (!expectedToken || params.token !== expectedToken) {
        throw new GameApiError("还没轮到你拆盒，或队长身份无效", 403);
      }
    }

    if (
      !targetBoxIndex ||
      !Number.isInteger(targetBoxIndex) ||
      targetBoxIndex < 1 ||
      targetBoxIndex > TOTAL_BOX_COUNT
    ) {
      throw new GameApiError("盲盒编号无效（必须为 1~20）", 400);
    }

    if (record.picks.some((p) => p.boxIndex === targetBoxIndex)) {
      throw new GameApiError(`#${targetBoxIndex} 号盲盒已经被拆开了`, 409);
    }

    const playerId = record.boxes[targetBoxIndex];
    const playerRow = record.players.find((p) => p.id === playerId);
    if (!playerRow) {
      throw new GameApiError("盲盒内容异常，请联系房主重开", 500);
    }

    const pickOrder = record.room.currentPickNo;
    const nowIso = new Date().toISOString();
    const { sortIndex: _s, ...playerPublic } = playerRow;
    const newPick: PickPublic = {
      id: crypto.randomUUID(),
      boxIndex: targetBoxIndex,
      team: currentTurn,
      pickOrder,
      pickedAt: nowIso,
      player: playerPublic,
    };

    record.picks.push(newPick);

    if (pickOrder >= TOTAL_BOX_COUNT) {
      record.room.status = "finished";
      record.room.currentTurn = null;
      record.room.currentPickNo = TOTAL_BOX_COUNT + 1;
      record.room.turnDeadlineAt = null;
      record.room.finishedAt = nowIso;
    } else {
      const nextPickNo = pickOrder + 1;
      record.room.currentPickNo = nextPickNo;
      record.room.currentTurn = getTurnForPick(
        record.room.firstTeam,
        record.room.draftMode,
        nextPickNo
      );
      record.room.turnDeadlineAt =
        record.room.turnSeconds > 0
          ? new Date(Date.now() + record.room.turnSeconds * 1000).toISOString()
          : null;
    }

    persistLocalRoomsMap(map);
    return { pick: newPick, room: record.room };
  }

  // Supabase 生产模式
  const sb = getSupabaseAdmin();
  const { data: roomRow } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (!roomRow) throw new GameApiError("房间不存在", 404);
  if (roomRow.status !== "playing" || !roomRow.current_turn || !roomRow.first_team) {
    throw new GameApiError("当前不在拆盒阶段", 409);
  }

  const currentTurn = roomRow.current_turn as TeamSide;
  const firstTeam = roomRow.first_team as TeamSide;
  const draftMode = roomRow.draft_mode as DraftMode;
  const pickOrder = roomRow.current_pick_no as number;

  let targetBoxIndex = params.boxIndex;

  if (params.autoTimeout) {
    if (
      !roomRow.turn_deadline_at ||
      Date.now() < new Date(roomRow.turn_deadline_at).getTime()
    ) {
      throw new GameApiError("当前回合尚未超时", 400);
    }
    const { data: openedRows } = await sb
      .from("room_picks")
      .select("box_index")
      .eq("room_id", roomRow.id);
    const openedSet = new Set((openedRows || []).map((r) => r.box_index as number));
    const remainingBoxes = Array.from({ length: TOTAL_BOX_COUNT }, (_, i) => i + 1).filter(
      (idx) => !openedSet.has(idx)
    );
    if (remainingBoxes.length === 0) {
      throw new GameApiError("所有盲盒已拆完", 409);
    }
    targetBoxIndex = remainingBoxes[crypto.randomInt(0, remainingBoxes.length)];
  } else {
    const { data: secretRow } = await sb
      .from("room_secrets")
      .select("captain_a_token, captain_b_token")
      .eq("room_id", roomRow.id)
      .single();

    const expectedToken =
      currentTurn === "A"
        ? secretRow?.captain_a_token
        : secretRow?.captain_b_token;
    if (!expectedToken || params.token !== expectedToken) {
      throw new GameApiError("还没轮到你拆盒，或队长身份无效", 403);
    }
  }

  if (
    !targetBoxIndex ||
    !Number.isInteger(targetBoxIndex) ||
    targetBoxIndex < 1 ||
    targetBoxIndex > TOTAL_BOX_COUNT
  ) {
    throw new GameApiError("盲盒编号无效（必须为 1~20）", 400);
  }

  // 服务端读取绝密映射表 room_boxes
  const { data: boxRow, error: boxErr } = await sb
    .from("room_boxes")
    .select("player_id")
    .eq("room_id", roomRow.id)
    .eq("box_index", targetBoxIndex)
    .maybeSingle();

  if (boxErr || !boxRow) {
    throw new GameApiError("未找到该盲盒的洗牌数据", 500);
  }

  // 插入公开表 room_picks（受 UNIQUE(room_id, box_index) 与 UNIQUE(room_id, pick_order) 并发保护）
  const { data: insertedPick, error: pickErr } = await sb
    .from("room_picks")
    .insert({
      room_id: roomRow.id,
      box_index: targetBoxIndex,
      player_id: boxRow.player_id,
      team: currentTurn,
      pick_order: pickOrder,
    })
    .select("*")
    .single();

  if (pickErr || !insertedPick) {
    if (pickErr?.code === "23505") {
      throw new GameApiError("该盲盒刚被拆开或回合已推进，请稍候同步", 409);
    }
    throw new GameApiError(`拆盒写入失败: ${pickErr?.message}`, 500);
  }

  const nowIso = new Date().toISOString();
  const isFinished = pickOrder >= TOTAL_BOX_COUNT;
  const nextPickNo = pickOrder + 1;
  const nextTurn = isFinished ? null : getTurnForPick(firstTeam, draftMode, nextPickNo);
  const nextDeadline =
    !isFinished && roomRow.turn_seconds > 0
      ? new Date(Date.now() + roomRow.turn_seconds * 1000).toISOString()
      : null;

  const { data: updatedRoomRow, error: updErr } = await sb
    .from("rooms")
    .update({
      status: isFinished ? "finished" : "playing",
      current_turn: nextTurn,
      current_pick_no: nextPickNo,
      turn_deadline_at: nextDeadline,
      finished_at: isFinished ? nowIso : null,
      updated_at: nowIso,
    })
    .eq("id", roomRow.id)
    .select("*")
    .single();

  if (updErr || !updatedRoomRow) {
    throw new GameApiError(`推进回合失败: ${updErr?.message}`, 500);
  }

  const { data: playerRow } = await sb
    .from("room_players")
    .select("*")
    .eq("id", boxRow.player_id)
    .single();

  if (!playerRow) {
    throw new GameApiError("球员信息读取失败", 500);
  }

  return {
    pick: {
      id: insertedPick.id,
      boxIndex: insertedPick.box_index,
      team: insertedPick.team,
      pickOrder: insertedPick.pick_order,
      pickedAt: insertedPick.picked_at,
      player: mapPlayerRow(playerRow as DbPlayerRow),
    },
    room: mapRoomRow(updatedRoomRow as DbRoomRow),
  };
}

export async function rematchRoom(
  rawCode: string,
  hostToken: string
): Promise<RoomPublic> {
  const code = rawCode.trim().toUpperCase();

  if (!isSupabaseConfigured()) {
    const map = getLocalRoomsMap();
    const record = map.get(code);
    if (!record) throw new GameApiError("房间不存在", 404);
    if (hostToken !== record.secrets.hostToken) {
      throw new GameApiError("仅房主可以重置再来一局", 403);
    }

    record.boxes = {};
    record.picks = [];
    record.room.status = "lobby";
    record.room.captainAReady = false;
    record.room.captainBReady = false;
    record.room.firstTeam = null;
    record.room.currentTurn = null;
    record.room.currentPickNo = 1;
    record.room.turnDeadlineAt = null;
    record.room.startedAt = null;
    record.room.finishedAt = null;
    record.room.roundNumber += 1;
    persistLocalRoomsMap(map);

    return record.room;
  }

  const sb = getSupabaseAdmin();
  const { data: roomRow } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!roomRow) throw new GameApiError("房间不存在", 404);

  const { data: secretRow } = await sb
    .from("room_secrets")
    .select("host_token")
    .eq("room_id", roomRow.id)
    .single();

  if (!secretRow || secretRow.host_token !== hostToken) {
    throw new GameApiError("仅房主可以重置再来一局", 403);
  }

  await sb.from("room_picks").delete().eq("room_id", roomRow.id);
  await sb.from("room_boxes").delete().eq("room_id", roomRow.id);

  const { data: updated, error } = await sb
    .from("rooms")
    .update({
      status: "lobby",
      captain_a_ready: false,
      captain_b_ready: false,
      first_team: null,
      current_turn: null,
      current_pick_no: 1,
      turn_deadline_at: null,
      started_at: null,
      finished_at: null,
      round_number: (roomRow.round_number || 1) + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", roomRow.id)
    .select("*")
    .single();

  if (error || !updated) {
    throw new GameApiError(`重开失败: ${error?.message}`, 500);
  }

  return mapRoomRow(updated as DbRoomRow);
}
