import { NextResponse } from "next/server";
import { getLocalReactions, pushLocalReaction } from "@/lib/server-store";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const url = new URL(request.url);
  const since = Number(url.searchParams.get("since") || "0");
  const reactions = getLocalReactions(code, Number.isFinite(since) ? since : 0);
  return NextResponse.json({ reactions });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = (await request.json()) as {
    kind?: "emoji" | "danmaku";
    content?: string;
    sender?: string;
  };
  const content = String(body.content || "").trim();
  if (!content) {
    return NextResponse.json({ error: "内容不能为空" }, { status: 400 });
  }
  const item = pushLocalReaction(code, {
    kind: body.kind === "danmaku" ? "danmaku" : "emoji",
    content,
    sender: String(body.sender || "观战球迷").trim(),
  });
  return NextResponse.json({ reaction: item }, { status: 201 });
}
