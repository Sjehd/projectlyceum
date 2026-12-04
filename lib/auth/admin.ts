import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type StaffRole = "admin" | "moderator";

export type AdminPermission =
  | "overview:view"
  | "projects:moderate"
  | "projects:feature"
  | "projects:delete"
  | "users:manage_roles"
  | "audit:view";

const PERMISSION_MATRIX: Record<StaffRole, readonly AdminPermission[]> = {
  admin: [
    "overview:view",
    "projects:moderate",
    "projects:feature",
    "projects:delete",
    "users:manage_roles",
    "audit:view",
  ],
  moderator: [
    "overview:view",
    "projects:moderate",
    "projects:feature",
    "audit:view",
  ],
};

export interface StaffSession {
  userId: string;
  email: string | null;
  role: StaffRole;
  isAdmin: boolean;
  isModerator: boolean;
  profile: Profile;
}

export function hasPermission(
  role: StaffRole,
  permission: AdminPermission
): boolean {
  return PERMISSION_MATRIX[role].includes(permission);
}

/**
 * Fetches verified Staff session without redirecting.
 * Ideal for Server Actions where returning `{ success: false, error }` is preferred.
 */
export async function getVerifiedStaffSession(): Promise<StaffSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) return null;

  const typedProfile = profile as Profile;
  if (typedProfile.role !== "admin" && typedProfile.role !== "moderator") {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    role: typedProfile.role,
    isAdmin: typedProfile.role === "admin",
    isModerator: typedProfile.role === "moderator",
    profile: typedProfile,
  };
}

/**
 * Strict Server Page/Layout Guard for any Staff route (Admin + Moderator).
 * - Unauthenticated -> redirects to /login
 * - Authenticated regular builder -> returns 404 (prevents leaking admin surface)
 */
export async function requireStaff(nextPath = "/admin"): Promise<StaffSession> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const typedProfile = profile as Profile | null;
  if (
    !typedProfile ||
    (typedProfile.role !== "admin" && typedProfile.role !== "moderator")
  ) {
    notFound();
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    role: typedProfile.role,
    isAdmin: typedProfile.role === "admin",
    isModerator: typedProfile.role === "moderator",
    profile: typedProfile,
  };
}

/**
 * Strict Server Action Guard for Admin-only operations.
 */
export async function getVerifiedAdminSession(): Promise<StaffSession | null> {
  const staff = await getVerifiedStaffSession();
  if (!staff || !staff.isAdmin) return null;
  return staff;
}

/**
 * Appends an immutable entry to admin_audit_logs.
 * Never throws so moderation UX is never broken if audit migration hasn't run yet.
 */
export async function logAdminAction(params: {
  actorId: string;
  actorRole: StaffRole;
  action: string;
  targetType: "project" | "profile" | "system";
  targetId: string;
  targetLabel?: string;
  metadata?: Record<string, unknown>;
}): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("admin_audit_logs").insert({
      actor_id: params.actorId,
      actor_role: params.actorRole,
      action: params.action,
      target_type: params.targetType,
      target_id: params.targetId,
      target_label: params.targetLabel ?? null,
      metadata: params.metadata ?? {},
    });
    if (error) {
      console.error("[audit] failed to record action", {
        action: params.action,
        error,
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error("[audit] failed to record action", {
      action: params.action,
      error,
    });
    return false;
  }
}