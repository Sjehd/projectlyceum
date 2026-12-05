import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ScrollText,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { AdminErrorState } from "@/components/admin/admin-error-state";
import type { AdminAuditLogWithActor } from "@/types/database";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils/format-date";

export const metadata: Metadata = {
  title: "Audit Log",
};

const PAGE_SIZE = 25;

type TargetFilter = "all" | "project" | "profile" | "system";
type RoleFilter = "all" | "admin" | "moderator";

const TARGET_TABS: Array<{ id: TargetFilter; label: string }> = [
  { id: "all", label: "All Events" },
  { id: "project", label: "Projects" },
  { id: "profile", label: "Roles & Profiles" },
];

const ROLE_TABS: Array<{ id: RoleFilter; label: string }> = [
  { id: "all", label: "All Staff" },
  { id: "admin", label: "Admin" },
  { id: "moderator", label: "Moderators" },
];

function getParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

function buildAuditHref(
  target: TargetFilter,
  role: RoleFilter,
  page: number
): string {
  const params = new URLSearchParams();
  if (target !== "all") params.set("target", target);
  if (role !== "all") params.set("role", role);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/audit?${qs}` : "/admin/audit";
}

function formatActionLabel(action: string): string {
  return action.replace(/_/g, " ");
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff("/admin/audit");
  const rawParams = await searchParams;

  const rawTarget = getParam(rawParams.target).trim() as TargetFilter;
  const target: TargetFilter = ["all", "project", "profile", "system"].includes(
    rawTarget
  )
    ? rawTarget
    : "all";

  const rawRole = getParam(rawParams.role).trim() as RoleFilter;
  const role: RoleFilter = ["all", "admin", "moderator"].includes(rawRole)
    ? rawRole
    : "all";

  const parsedPage = Number.parseInt(getParam(rawParams.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const supabase = await createClient();

  let query = supabase
    .from("admin_audit_logs")
    .select(
      `
      *,
      profiles:actor_id (
        username,
        full_name,
        avatar_url
      )
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (target !== "all") {
    query = query.eq("target_type", target);
  }

  if (role !== "all") {
    query = query.eq("actor_role", role);
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("[admin/audit] failed to load audit log", error);
    return <AdminErrorState href="/admin/audit" />;
  }

  const logs = (data as unknown as AdminAuditLogWithActor[] | null) ?? [];
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-6">
      <header className="space-y-1.5 border-b border-border pb-6">
        <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
          Append-Only Governance Ledger
        </p>
        <h1 className="font-serif text-2xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-3xl">
          Audit Log
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Every moderation decision and staff role change is permanently
          recorded. Entries cannot be modified or deleted through the platform
          API.
        </p>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {TARGET_TABS.map((tab) => {
            const active = target === tab.id;
            return (
              <Link
                key={tab.id}
                href={buildAuditHref(tab.id, role, 1)}
                className={cn(
                  "inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-background hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_TABS.map((tab) => {
            const active = role === tab.id;
            return (
              <Link
                key={tab.id}
                href={buildAuditHref(target, tab.id, 1)}
                className={cn(
                  "inline-flex h-8 items-center rounded-md border px-2.5 font-mono text-[11px] transition-colors",
                  active
                    ? "border-foreground/40 bg-secondary text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Ledger Feed */}
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border bg-background/50 px-5 py-3 font-mono text-[11px] text-muted-foreground">
          <span>
            {totalCount} recorded {totalCount === 1 ? "event" : "events"}
          </span>
          <span>IMMUTABLE</span>
        </div>

        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-background">
              <ScrollText className="size-4 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No Audit Events Recorded
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Once moderators or admins approve, reject, feature, or manage
              roles, every event will appear here with timestamps and metadata.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {logs.map((entry) => {
              const reason =
                typeof entry.metadata?.reason === "string"
                  ? entry.metadata.reason
                  : null;
              const slug =
                typeof entry.metadata?.slug === "string"
                  ? entry.metadata.slug
                  : null;
              const prevRole =
                typeof entry.metadata?.previous_role === "string"
                  ? entry.metadata.previous_role
                  : null;
              const newRole =
                typeof entry.metadata?.new_role === "string"
                  ? entry.metadata.new_role
                  : null;

              const isDestructive =
                entry.action === "project_deleted" ||
                entry.action === "project_rejected" ||
                entry.action === "role_demoted_builder";

              return (
                <div key={entry.id} className="px-5 py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase",
                          isDestructive
                            ? "border-destructive/60 bg-destructive/15 text-red-400"
                            : "border-border bg-background text-foreground"
                        )}
                      >
                        {formatActionLabel(entry.action)}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                        {entry.actor_role === "admin" ? (
                          <ShieldCheck className="size-2.5 text-primary" />
                        ) : (
                          <Shield className="size-2.5" />
                        )}
                        <span>
                          {entry.actor_role === "admin"
                            ? "Admin"
                            : "Moderator"}
                        </span>
                      </span>

                      {entry.profiles?.username ? (
                        <Link
                          href={`/@${entry.profiles.username}`}
                          className="font-mono text-[11px] text-foreground transition-colors hover:text-primary"
                        >
                          @{entry.profiles.username}
                        </Link>
                      ) : (
                        <span className="font-mono text-[11px] text-foreground">
                          system
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono text-[10px] uppercase text-muted-foreground/70">
                      {entry.target_type}:
                    </span>

                    {entry.target_type === "project" &&
                    slug &&
                    entry.action !== "project_deleted" ? (
                      <Link
                        href={`/p/${slug}`}
                        target="_blank"
                        className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                      >
                        {entry.target_label || slug}
                      </Link>
                    ) : entry.target_type === "profile" &&
                      entry.target_label?.startsWith("@") ? (
                      <Link
                        href={`/${entry.target_label}`}
                        target="_blank"
                        className="font-mono font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                      >
                        {entry.target_label}
                      </Link>
                    ) : (
                      <span className="font-medium text-foreground">
                        {entry.target_label || entry.target_id}
                      </span>
                    )}

                    {prevRole && newRole && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        ({prevRole} → {newRole})
                      </span>
                    )}
                  </div>

                  {reason && (
                    <p className="rounded-sm border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">
                      Reason: {reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
          <span className="font-mono text-muted-foreground">
            Page <span className="text-foreground">{currentPage}</span> of{" "}
            <span className="text-foreground">{totalPages}</span>
          </span>

          <div className="flex items-center gap-2">
            {currentPage > 1 ? (
              <Link
                href={buildAuditHref(target, role, currentPage - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs text-foreground transition-colors hover:bg-accent"
              >
                <ChevronLeft className="size-3.5" />
                <span>Prev</span>
              </Link>
            ) : (
              <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border border-border bg-card/40 px-3 text-xs text-muted-foreground/40">
                <ChevronLeft className="size-3.5" />
                <span>Prev</span>
              </span>
            )}

            {currentPage < totalPages ? (
              <Link
                href={buildAuditHref(target, role, currentPage + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs text-foreground transition-colors hover:bg-accent"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" />
              </Link>
            ) : (
              <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border border-border bg-card/40 px-3 text-xs text-muted-foreground/40">
                <span>Next</span>
                <ChevronRight className="size-3.5" />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}