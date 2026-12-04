import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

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