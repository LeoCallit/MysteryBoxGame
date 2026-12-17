import { NextResponse } from "next/server";
import { createRoom, GameApiError, type CreateRoomParams } from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateRoomParams;
    const result = await createRoom(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "创建房间失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
