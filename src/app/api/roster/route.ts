import { NextResponse } from "next/server";
import { createRosterPlayer, listRosterPlayers } from "@/lib/roster-store";
import { GameApiError } from "@/lib/server-store";
import type { PlayerInput } from "@/types/game";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listRosterPlayers();
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "读取球员库失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<PlayerInput>;
    const player = await createRosterPlayer(body);
    return NextResponse.json({ player }, { status: 201 });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "新增球员失败" },
      { status: 500 }
    );
  }
}
