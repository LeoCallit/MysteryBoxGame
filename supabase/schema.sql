-- ============================================================================
-- ZBA 篮球运动员盲盒约战分队小游戏 - Supabase PostgreSQL Schema
-- 在 Supabase Dashboard -> SQL Editor 中整段粘贴并点击 Run 即可完成初始化
-- ============================================================================

-- 1. 房间主表（公开只读，仅服务端 Service Role 可写入）
CREATE TABLE IF NOT EXISTS public.rooms (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text UNIQUE NOT NULL,
  title             text NOT NULL,
  status            text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'playing', 'finished')),
  draft_mode        text NOT NULL DEFAULT 'alternate' CHECK (draft_mode IN ('alternate', 'snake')),
  turn_seconds      int  NOT NULL DEFAULT 0 CHECK (turn_seconds >= 0 AND turn_seconds <= 300),
  show_pool_preview boolean NOT NULL DEFAULT true,
  team_a_name       text NOT NULL DEFAULT '炽焰红队',
  team_b_name       text NOT NULL DEFAULT '雷霆蓝队',
  captain_a_name    text,
  captain_b_name    text,
  captain_a_ready   boolean NOT NULL DEFAULT false,
  captain_b_ready   boolean NOT NULL DEFAULT false,
  first_team        text CHECK (first_team IN ('A', 'B')),
  current_turn      text CHECK (current_turn IN ('A', 'B')),
  current_pick_no   int NOT NULL DEFAULT 1 CHECK (current_pick_no BETWEEN 1 AND 21),
  turn_deadline_at  timestamptz,
  started_at        timestamptz,
  finished_at       timestamptz,
  round_number      int NOT NULL DEFAULT 1,
  has_passcode      boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms(code);

-- 2. 房间密钥表（绝密：开启 RLS 且无任何 anon 策略，前端完全不可读）
CREATE TABLE IF NOT EXISTS public.room_secrets (
  room_id           uuid PRIMARY KEY REFERENCES public.rooms(id) ON DELETE CASCADE,
  host_token        text NOT NULL,
  captain_a_token   text,
  captain_b_token   text,
  join_passcode     text
);

-- 3. 20名球员候选池表（公开只读，仅服务端可写入）
CREATE TABLE IF NOT EXISTS public.room_players (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id           uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sort_index        int NOT NULL DEFAULT 0,
  name              text NOT NULL,
  stars             int NOT NULL CHECK (stars BETWEEN 2 AND 5),
  position          text NOT NULL DEFAULT '全能',
  jersey_number     text NOT NULL DEFAULT '',
  avatar_url        text NOT NULL DEFAULT '',
  bio               text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_room_players_room_id ON public.room_players(room_id);

-- 4. 盲盒秘密映射表（绝密防透视核心：RLS 彻底禁止前端读取，仅服务端 Service Role 可查）
CREATE TABLE IF NOT EXISTS public.room_boxes (
  room_id           uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  box_index         int NOT NULL CHECK (box_index BETWEEN 1 AND 20),
  player_id         uuid NOT NULL REFERENCES public.room_players(id) ON DELETE CASCADE,
  PRIMARY KEY (room_id, box_index),
  UNIQUE (room_id, player_id)
);

-- 5. 已拆盲盒公开记录表（公开只读 + 开启 Realtime，驱动全员同步开盒动画）
CREATE TABLE IF NOT EXISTS public.room_picks (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id           uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  box_index         int NOT NULL CHECK (box_index BETWEEN 1 AND 20),
  player_id         uuid NOT NULL REFERENCES public.room_players(id) ON DELETE CASCADE,
  team              text NOT NULL CHECK (team IN ('A', 'B')),
  pick_order        int NOT NULL CHECK (pick_order BETWEEN 1 AND 20),
  picked_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, box_index),
  UNIQUE (room_id, pick_order),
  UNIQUE (room_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_room_picks_room_id ON public.room_picks(room_id);

-- ============================================================================
-- 行级安全策略（RLS）：从数据库底层杜绝抓包透视未拆盲盒与伪造写操作
-- ============================================================================
ALTER TABLE public.rooms        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_boxes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_picks   ENABLE ROW LEVEL SECURITY;

-- 公开表仅允许 SELECT（所有写操作均经由 Next.js API Route + Service Role Key）
DROP POLICY IF EXISTS "rooms_public_read" ON public.rooms;
CREATE POLICY "rooms_public_read" ON public.rooms
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "room_players_public_read" ON public.room_players;
CREATE POLICY "room_players_public_read" ON public.room_players
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "room_picks_public_read" ON public.room_picks;
CREATE POLICY "room_picks_public_read" ON public.room_picks
  FOR SELECT USING (true);

-- room_secrets 与 room_boxes 刻意不创建任何 SELECT/INSERT/UPDATE/DELETE 策略，
-- 因此前端 anon key 永远无法读取或修改！

-- ============================================================================
-- 开启 Supabase Realtime 发布（实时监听 rooms 状态变更与 room_picks 新增）
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'rooms'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'room_picks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.room_picks;
  END IF;
END $$;

-- ============================================================================
-- 6. ZBA 常驻球员库表（持久化管理联赛所有球员，每次建房直接从中勾选 20 人）
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.roster_players (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  stars             int NOT NULL CHECK (stars BETWEEN 2 AND 5),
  position          text NOT NULL DEFAULT '全能',
  jersey_number     text NOT NULL DEFAULT '',
  avatar_url        text NOT NULL DEFAULT '',
  bio               text NOT NULL DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_roster_players_stars ON public.roster_players(stars DESC, created_at ASC);

ALTER TABLE public.roster_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roster_players_public_read" ON public.roster_players;
CREATE POLICY "roster_players_public_read" ON public.roster_players
  FOR SELECT USING (true);

