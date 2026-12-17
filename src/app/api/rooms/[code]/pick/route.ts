import { NextResponse } from "next/server";
import {
  GameApiError,
  pickMysteryBox,
  type PickBoxParams,
} from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as PickBoxParams;
    const result = await pickMysteryBox(code, body);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GameApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "拆盒失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
