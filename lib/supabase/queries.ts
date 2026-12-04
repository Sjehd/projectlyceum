import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import type { ArchiveFacets } from "@/lib/utils/archive-params";
import type { Profile } from "@/types/database";

export const PROJECT_CARD_SELECT = `
  id,
  slug,
  owner_id,
  title,
  tagline,
  thumbnail_url,
  repo_url,
  live_url,
  university,
  category,
  tech_stack,
  github_stars,
  license,
  looking_for_contributors,
  needed_roles,
  is_approved,
  moderation_status,
  rejection_reason,
  is_featured,
  upvote_count,
  created_at,
  profiles:owner_id (
    username,
    full_name,
    avatar_url,
    university
  )
`;

const EMPTY_ARCHIVE_FACETS: ArchiveFacets = {
  totalApproved: 0,
  contributorsCount: 0,
  featuredCount: 0,
  byUniversity: {},
  byCategory: {},
};

function normalizeCount(value: unknown): number {
  const count =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : 0;
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

function normalizeCountMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value).map(([key, count]) => [key, normalizeCount(count)])
  );
}

export async function fetchArchiveFacets(): Promise<{
  facets: ArchiveFacets;
  error: Error | null;
}> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) {
    return {
      facets: EMPTY_ARCHIVE_FACETS,
      error: new Error("Supabase environment variables are not configured."),
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_archive_facets");
    if (error) {
      return { facets: EMPTY_ARCHIVE_FACETS, error: new Error(error.message) };
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return {
        facets: EMPTY_ARCHIVE_FACETS,
        error: new Error("Archive facets RPC returned an invalid response."),
      };
    }

    const raw = data as Record<string, unknown>;
    return {
      facets: {
        totalApproved: normalizeCount(raw.totalApproved),
        contributorsCount: normalizeCount(raw.contributorsCount),
        featuredCount: normalizeCount(raw.featuredCount),
        byUniversity: normalizeCountMap(raw.byUniversity),
        byCategory: normalizeCountMap(raw.byCategory),
      },
      error: null,
    };
  } catch (error) {
    return {
      facets: EMPTY_ARCHIVE_FACETS,
      error:
        error instanceof Error
          ? error
          : new Error("Failed to load archive facets."),
    };
  }
}

export interface CurrentSession {
  userId: string;
  email: string | null;
  profile: Profile | null;
  isStaff: boolean;
  isAdmin: boolean;
}

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) return null;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const typedProfile = (profile as Profile | null) ?? null;

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: typedProfile,
    isStaff:
      typedProfile?.role === "admin" || typedProfile?.role === "moderator",
    isAdmin: typedProfile?.role === "admin",
  };
}