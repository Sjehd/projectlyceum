import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  const headers = { "Cache-Control": "no-store, max-age=0" };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { status: "degraded", database: "error", timestamp },
      { status: 503, headers }
    );
  }

  try {
    const supabase = createClient(url, key);
    const { error } = await supabase
      .from("profiles")
      .select("id", { head: true, count: "exact" });

    if (error) throw error;

    return NextResponse.json(
      { status: "ok", database: "connected", timestamp },
      { status: 200, headers }
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "error", timestamp },
      { status: 503, headers }
    );
  }
}
