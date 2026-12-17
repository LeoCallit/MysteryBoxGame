import { NextResponse } from "next/server";
import { GameApiError, rematchRoom } from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as { hostToken?: string };
    const room = await rematchRoom(code, body.hostToken || "");
    return NextResponse.json({ room });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "重开对局失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
