import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  ProjectsManager,
  type AdminProjectFilterStatus,
} from "@/components/admin/projects-manager";
import { AdminErrorState } from "@/components/admin/admin-error-state";
import { PROJECT_CARD_SELECT } from "@/lib/supabase/queries";
import type { ProjectCardItem } from "@/types/database";

export const metadata: Metadata = {
  title: "All Builds",
};

const PAGE_SIZE = 15;
const VALID_STATUSES: AdminProjectFilterStatus[] = [
  "all",
  "approved",
  "pending",
  "rejected",
  "featured",
];

function getParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [staff, rawParams] = await Promise.all([
    requireStaff("/admin/projects"),
    searchParams,
  ]);

  const rawStatus = getParam(rawParams.status).trim() as AdminProjectFilterStatus;
  const status: AdminProjectFilterStatus = VALID_STATUSES.includes(rawStatus)
    ? rawStatus
    : "all";

  const q = getParam(rawParams.q).trim().slice(0, 80);
  const parsedPage = Number.parseInt(getParam(rawParams.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select(PROJECT_CARD_SELECT, { count: "exact" })
    .order("created_at", { ascending: false });

  if (status === "approved") {
    query = query.eq("is_approved", true);
  } else if (status === "pending") {
    query = query.eq("moderation_status", "pending");
  } else if (status === "rejected") {
    query = query.eq("moderation_status", "rejected");
  } else if (status === "featured") {
    query = query.eq("is_approved", true).eq("is_featured", true);
  }

  if (q) {
    const safeQ = q.replace(/["\\(),%]/g, " ").trim();
    if (safeQ) {
      query = query.or(`title.ilike."%${safeQ}%",slug.ilike."%${safeQ}%"`);
    }
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("[admin/projects] failed to load projects", error);
    return <AdminErrorState href="/admin/projects" />;
  }

  const projects = (data as unknown as ProjectCardItem[] | null) ?? [];
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-border pb-6">
        <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
          Archive Catalog Management
        </p>
        <h1 className="font-serif text-2xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-3xl">
          All Builds
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Curate featured projects, unpublish builds for re-review, or manage
          the entire Project Lyceum catalog.
        </p>
      </header>

      <ProjectsManager
        projects={projects}
        isAdmin={staff.isAdmin}
        currentStatus={status}
        currentQuery={q}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
      />
    </div>
  );
}