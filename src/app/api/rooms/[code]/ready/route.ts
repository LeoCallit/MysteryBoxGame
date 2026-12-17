import { NextResponse } from "next/server";
import {
  GameApiError,
  readyOrStartDraft,
  type ReadyOrStartParams,
} from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as ReadyOrStartParams;
    const result = await readyOrStartDraft(code, body);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "更新准备状态失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
