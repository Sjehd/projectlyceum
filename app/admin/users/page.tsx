import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminErrorState } from "@/components/admin/admin-error-state";
import {
  UsersManager,
  type AdminUserRoleFilter,
  type ProfileWithBuildCount,
} from "@/components/admin/users-manager";
import type { Profile } from "@/types/database";

export const metadata: Metadata = {
  title: "Builders & Roles",
};

const PAGE_SIZE = 20;
const VALID_ROLES: AdminUserRoleFilter[] = [
  "all",
  "admin",
  "moderator",
  "builder",
];

function getParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("/admin/users");

  // Strict BDFL Clearance Wall — Moderators never fetch or see role management controls
  if (!staff.isAdmin) {
    return <AdminAccessDenied />;
  }

  const rawParams = await searchParams;
  const rawRole = getParam(rawParams.role).trim() as AdminUserRoleFilter;
  const roleFilter: AdminUserRoleFilter = VALID_ROLES.includes(rawRole)
    ? rawRole
    : "all";

  const q = getParam(rawParams.q).trim().slice(0, 80);
  const parsedPage = Number.parseInt(getParam(rawParams.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (roleFilter !== "all") {
    query = query.eq("role", roleFilter);
  }

  if (q) {
    const safeQ = q.replace(/["\\(),%]/g, " ").trim();
    if (safeQ) {
      query = query.or(
        `username.ilike."%${safeQ}%",full_name.ilike."%${safeQ}%"`
      );
    }
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error) {
    console.error("[admin/users] failed to load profiles", error);
    return <AdminErrorState href="/admin/users" />;
  }
  const baseProfiles = (data as Profile[] | null) ?? [];

  // Count builds per profile on this page in a single lightweight query
  const countsByOwner = new Map<string, number>();
  if (baseProfiles.length > 0) {
    const ownerIds = baseProfiles.map((p) => p.id);
    const { data: projectOwners, error: ownersError } = await supabase
      .from("projects")
      .select("owner_id")
      .in("owner_id", ownerIds);

    if (ownersError) {
      console.error("[admin/users] failed to load project ownership counts", ownersError);
      return <AdminErrorState href="/admin/users" />;
    }

    for (const row of projectOwners ?? []) {
      const id = (row as { owner_id: string }).owner_id;
      countsByOwner.set(id, (countsByOwner.get(id) ?? 0) + 1);
    }
  }

  const profiles: ProfileWithBuildCount[] = baseProfiles.map((profile) => ({
    ...profile,
    build_count: countsByOwner.get(profile.id) ?? 0,
  }));

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-border pb-6">
        <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
          BDFL Exclusive · Access Control
        </p>
        <h1 className="font-serif text-2xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-3xl">
          Builders &amp; Roles
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Delegate moderation queue triage to trusted community moderators while
          retaining sole BDFL authority over permanent deletions and governance.
        </p>
      </header>

      <UsersManager
        profiles={profiles}
        currentAdminId={staff.userId}
        currentRoleFilter={roleFilter}
        currentQuery={q}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
      />
    </div>
  );
}