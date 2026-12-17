import { NextResponse } from "next/server";
import { bulkImportRosterPlayers } from "@/lib/roster-store";
import { GameApiError } from "@/lib/server-store";
import type { PlayerInput } from "@/types/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      players?: Partial<PlayerInput>[];
      dedupeByName?: boolean;
    };
    const result = await bulkImportRosterPlayers(
      body.players || [],
      body.dedupeByName !== false
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "批量导入失败" },
      { status: 500 }
    );
  }
}
