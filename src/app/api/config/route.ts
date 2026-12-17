import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    mode: isSupabaseConfigured() ? "supabase" : "local",
  });
}
