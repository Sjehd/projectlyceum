import { NextResponse } from "next/server";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";

export interface SearchProjectHit {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  university: string;
  category: string;
  thumbnail_url: string;
  upvote_count: number;
  looking_for_contributors: boolean;
}

export interface SearchBuilderHit {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  university: string;
  role: "builder" | "moderator" | "admin";
}

export interface GlobalSearchResponse {
  projects: SearchProjectHit[];
  builders: SearchBuilderHit[];
}

function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/["\\(),%]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get("q") || "").trim().slice(0, 80);

  const cacheHeaders = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
  };

  const normalized = sanitizeSearchTerm(rawQuery);
  const handleQuery = sanitizeSearchTerm(rawQuery.replace(/^@+/, ""));

  if (normalized.length < 2 && handleQuery.length < 2) {
    return NextResponse.json<GlobalSearchResponse>(
      { projects: [], builders: [] },
      { status: 200, headers: cacheHeaders }
    );
  }

  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) {
    return NextResponse.json<GlobalSearchResponse>(
      { projects: [], builders: [] },
      { status: 200, headers: cacheHeaders }
    );
  }

  try {
    const supabase = await createClient();

    const projectQuery =
      normalized.length >= 2
        ? supabase
            .from("projects")
            .select(
              "id, slug, title, tagline, university, category, thumbnail_url, upvote_count, looking_for_contributors"
            )
            .eq("is_approved", true)
            .or(
              `search_vector.wfts(english)."${normalized}",title.ilike."%${normalized}%",tagline.ilike."%${normalized}%"`
            )
            .order("is_featured", { ascending: false })
            .order("upvote_count", { ascending: false })
            .limit(5)
        : Promise.resolve({ data: [], error: null });

    const builderQuery =
      handleQuery.length >= 2
        ? supabase
            .from("profiles")
            .select("id, username, full_name, avatar_url, university, role")
            .or(
              `username.ilike."%${handleQuery}%",full_name.ilike."%${handleQuery}%"`
            )
            .order("created_at", { ascending: false })
            .limit(5)
        : Promise.resolve({ data: [], error: null });

    const [projectsRes, buildersRes] = await Promise.all([
      projectQuery,
      builderQuery,
    ]);

    return NextResponse.json<GlobalSearchResponse>(
      {
        projects: projectsRes.error
          ? []
          : ((projectsRes.data as SearchProjectHit[] | null) ?? []),
        builders: buildersRes.error
          ? []
          : ((buildersRes.data as SearchBuilderHit[] | null) ?? []),
      },
      { status: 200, headers: cacheHeaders }
    );
  } catch {
    return NextResponse.json<GlobalSearchResponse>(
      { projects: [], builders: [] },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}