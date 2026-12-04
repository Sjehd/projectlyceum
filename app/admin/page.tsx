import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  FolderGit2,
  Lock,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import { hasPermission, requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { AdminErrorState } from "@/components/admin/admin-error-state";
import type {
  AdminAuditLogWithActor,
  ProjectWithAuthor,
} from "@/types/database";
import { formatDateTime } from "@/lib/utils/format-date";

export default async function AdminOverviewPage() {
  const staff = await requireStaff("/admin");
  const supabase = await createClient();

  const [
    pendingCountRes,
    approvedCountRes,
    rejectedCountRes,
    featuredCountRes,
    buildersCountRes,
    staffCountRes,
    pendingPreviewRes,
    auditRes,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("moderation_status", "pending"),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", true),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("moderation_status", "rejected"),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", true)
      .eq("is_featured", true),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("role", ["admin", "moderator"]),
    supabase
      .from("projects")
      .select(
        `
        *,
        profiles:owner_id (
          username,
          full_name,
          avatar_url,
          university
        )
      `
      )
      .eq("moderation_status", "pending")
      .order("created_at", { ascending: true })
      .limit(5),
    supabase
      .from("admin_audit_logs")
      .select(
        `
        *,
        profiles:actor_id (
          username,
          full_name,
          avatar_url
        )
      `
      )
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const queryErrors = [
    pendingCountRes.error,
    approvedCountRes.error,
    rejectedCountRes.error,
    featuredCountRes.error,
    buildersCountRes.error,
    staffCountRes.error,
    pendingPreviewRes.error,
    auditRes.error,
  ].filter(Boolean);

  if (queryErrors.length > 0) {
    console.error("[admin] failed to load overview data", queryErrors);
    return <AdminErrorState href="/admin" />;
  }

  const pendingCount = pendingCountRes.count ?? 0;
  const approvedCount = approvedCountRes.count ?? 0;
  const rejectedCount = rejectedCountRes.count ?? 0;
  const featuredCount = featuredCountRes.count ?? 0;
  const buildersCount = buildersCountRes.count ?? 0;
  const staffCount = staffCountRes.count ?? 0;

  const pendingPreview =
    (pendingPreviewRes.data as unknown as ProjectWithAuthor[] | null) ?? [];

  const auditLogs =
    (auditRes.data as unknown as AdminAuditLogWithActor[] | null) ?? [];

  const permissionsSummary = [
    {
      label: "Approve & Reject Submissions",
      allowed: hasPermission(staff.role, "projects:moderate"),
    },
    {
      label: "Feature / Curate Live Builds",
      allowed: hasPermission(staff.role, "projects:feature"),
    },
    {
      label: "Inspect Moderation Audit Ledger",
      allowed: hasPermission(staff.role, "audit:view"),
    },
    {
      label: "Permanently Delete Projects",
      allowed: hasPermission(staff.role, "projects:delete"),
    },
    {
      label: "Promote / Demote Moderators",
      allowed: hasPermission(staff.role, "users:manage_roles"),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            {staff.isAdmin
              ? "BDFL Governance · Full Control"
              : "Moderation Clearance · Triage"}
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-3xl">
            Control Center
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Monitor incoming student submissions, maintain archive quality, and
            track governance actions across Project Lyceum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/queue"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Clock className="size-3.5" />
            <span>
              Open Queue{pendingCount > 0 ? ` (${pendingCount})` : ""}
            </span>
          </Link>

          {staff.isAdmin && (
            <Link
              href="/admin/users"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
            >
              <Users className="size-3.5" />
              <span>Manage Roles</span>
            </Link>
          )}
        </div>
      </header>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Link
          href="/admin/queue"
          className="group rounded-md border border-border bg-card p-5 transition-colors hover:border-foreground/35"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Pending Queue
            </span>
            <Clock
              className={
                pendingCount > 0
                  ? "size-4 text-primary"
                  : "size-4 text-muted-foreground"
              }
            />
          </div>
          <p className="mt-3 font-mono text-2xl font-medium text-foreground">
            {pendingCount}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {pendingCount > 0
              ? "Awaiting review"
              : "All caught up"}
          </p>
        </Link>

        <Link
          href="/admin/projects"
          className="group rounded-md border border-border bg-card p-5 transition-colors hover:border-foreground/35"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Live Builds
            </span>
            <CheckCircle2 className="size-4 text-muted-foreground group-hover:text-foreground" />
          </div>
          <p className="mt-3 font-mono text-2xl font-medium text-foreground">
            {approvedCount}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Sparkles className="size-3" />
            <span>{featuredCount} featured</span>
          </p>
        </Link>

        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Needs Revision
            </span>
            <XCircle className="size-4 text-muted-foreground" />
          </div>
          <p className="mt-3 font-mono text-2xl font-medium text-foreground">
            {rejectedCount}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Rejected submissions
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Builders
            </span>
            <Users className="size-4 text-muted-foreground" />
          </div>
          <p className="mt-3 font-mono text-2xl font-medium text-foreground">
            {buildersCount}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {staffCount} staff ({staff.isAdmin ? "BDFL + Mods" : "Active"})
          </p>
        </div>
      </section>

      {/* Main Split Workspace: Pending Queue Preview (7 cols) | Governance & Audit (5 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* LEFT: Oldest Pending Submissions (FIFO Queue Preview) */}
        <section className="rounded-md border border-border bg-card xl:col-span-7">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                Priority FIFO Queue
              </p>
              <h2 className="mt-0.5 text-sm font-medium text-foreground">
                Awaiting Approval
              </h2>
            </div>

            <Link
              href="/admin/queue"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>Full Queue</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {pendingPreview.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-background">
                <FolderGit2 className="size-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Queue is Clear
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                No pending builds are waiting for review right now.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {pendingPreview.map((project) => (
                <div
                  key={project.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-muted-foreground">
                      <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 text-foreground">
                        {getUniversityShort(project.university)}
                      </span>
                      <span>{project.category}</span>
                      <span>·</span>
                      <span>{formatDateTime(project.created_at)}</span>
                    </div>

                    <p className="truncate text-sm font-medium text-foreground">
                      {project.title}
                    </p>

                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      by{" "}
                      {project.profiles?.username ? (
                        <Link
                          href={`/@${project.profiles.username}`}
                          className="transition-colors hover:text-foreground"
                        >
                          @{project.profiles.username}
                        </Link>
                      ) : (
                        "builder"
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/p/${project.slug}`}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="size-3" />
                    </Link>
                    <Link
                      href="/admin/queue"
                      className="inline-flex h-8 items-center rounded-md bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT: Clearance Matrix + Recent Immutable Audit Feed */}
        <div className="space-y-6 xl:col-span-5">
          {/* Active Clearance & Permissions */}
          <section className="rounded-md border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                  Active Clearance
                </p>
                <h2 className="mt-0.5 text-sm font-medium text-foreground">
                  {staff.isAdmin
                    ? "BDFL Administrator"
                    : "Community Moderator"}
                </h2>
              </div>
              <ShieldCheck className="size-4 text-primary" />
            </div>

            <ul className="space-y-2.5 text-xs">
              {permissionsSummary.map((perm) => (
                <li
                  key={perm.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span
                    className={
                      perm.allowed
                        ? "text-foreground"
                        : "text-muted-foreground/50"
                    }
                  >
                    {perm.label}
                  </span>
                  {perm.allowed ? (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                      <Check className="size-3 text-primary" />
                      Allowed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-border/60 bg-background/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/60">
                      <Lock className="size-2.5" />
                      BDFL Only
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Recent Audit Ledger */}
          <section className="rounded-md border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <ScrollText className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-medium text-foreground">
                  Recent Audit Trail
                </h2>
              </div>

              <Link
                href="/admin/audit"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>All</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            {auditLogs.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-xs text-muted-foreground">
                  No governance events logged yet. Every approval, rejection,
                  and role change will be recorded here automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {auditLogs.map((entry) => (
                  <div key={entry.id} className="px-5 py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-foreground">
                        {entry.action.replace(/_/g, " ")}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    <p className="truncate text-muted-foreground">
                      {entry.profiles?.username ? (
                        <Link
                          href={`/@${entry.profiles.username}`}
                          className="font-mono text-foreground transition-colors hover:text-primary"
                        >
                          @{entry.profiles.username}
                        </Link>
                      ) : (
                        <span className="font-mono text-foreground">
                          {entry.actor_role}
                        </span>
                      )}{" "}
                      → {entry.target_label || entry.target_id}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}