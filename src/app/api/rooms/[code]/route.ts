import { NextResponse } from "next/server";
import { GameApiError, getRoomState } from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const url = new URL(request.url);
    const clientId = url.searchParams.get("clientId") || undefined;
    const state = await getRoomState(code, clientId);
    return NextResponse.json(state, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "获取房间失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
