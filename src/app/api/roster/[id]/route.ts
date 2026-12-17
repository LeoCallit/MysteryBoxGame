import { NextResponse } from "next/server";
import { deleteRosterPlayer, updateRosterPlayer } from "@/lib/roster-store";
import { GameApiError } from "@/lib/server-store";
import type { PlayerInput } from "@/types/game";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<PlayerInput>;
    const player = await updateRosterPlayer(id, body);
    return NextResponse.json({ player });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "更新球员失败" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteRosterPlayer(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "删除球员失败" },
      { status: 500 }
    );
  }
}
