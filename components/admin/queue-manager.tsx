"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Star,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import {
  approveProjectAction,
  rejectProjectAction,
} from "@/app/admin/actions";
import type { ProjectWithAuthor } from "@/types/database";
import { cn } from "@/lib/utils";
import { GithubIcon } from "@/components/icons/social-icons";
import { formatDateTime } from "@/lib/utils/format-date";
import { TechBadge } from "@/components/ui/tech-badge";

interface QueueManagerProps {
  initialProjects: ProjectWithAuthor[];
  currentPage: number;
  totalPages: number;
  totalPending: number;
}

const REJECT_PRESETS = [
  "Repository link is broken, private, or empty. Make the repo public and resubmit.",
  "Project description is too brief. Add technical context, architecture, or setup steps.",
  "Thumbnail image is low quality or unrelated to the project. Please upload a clean 16:9 screenshot.",
  "Submission appears to be a tutorial clone or incomplete placeholder.",
] as const;

export function QueueManager({
  initialProjects,
  currentPage,
  totalPages,
  totalPending,
}: QueueManagerProps) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();

  const [expandedId, setExpandedId] = useState<string | null>(
    initialProjects[0]?.id ?? null
  );
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleApprove(projectId: string) {
    setBanner(null);
    setBusyId(projectId);

    try {
      const result = await approveProjectAction(projectId);
      if (!result.success) {
        setBanner({
          type: "error",
          text: result.error || "Could not approve project.",
        });
        return;
      }

      setBanner({
        type: "success",
        text: result.message || "Project approved.",
      });
      if (rejectingId === projectId) {
        setRejectingId(null);
        setRejectReason("");
      }

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setBanner({
        type: "error",
        text: "Could not approve project. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(projectId: string) {
    setBanner(null);
    setBusyId(projectId);

    try {
      const result = await rejectProjectAction(projectId, rejectReason);
      if (!result.success) {
        setBanner({
          type: "error",
          text: result.error || "Could not reject project.",
        });
        return;
      }

      setBanner({
        type: "success",
        text: result.message || "Project marked as needing revision.",
      });
      setRejectingId(null);
      setRejectReason("");

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setBanner({
        type: "error",
        text: "Could not reject project. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  if (initialProjects.length === 0) {
    return (
      <div className="space-y-4">
        {banner && (
          <div
            className={cn(
              "rounded-md border px-4 py-3 text-xs",
              banner.type === "success"
                ? "border-border bg-card text-foreground"
                : "border-destructive/70 bg-destructive/15 text-foreground"
            )}
          >
            {banner.text}
          </div>
        )}

        <div className="flex flex-col items-center justify-center rounded-md border border-border bg-card px-6 py-20 text-center">
          <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
            <CheckCircle2 className="size-5 text-primary" />
          </div>
          <h2 className="font-serif text-lg font-medium tracking-[0.06em] uppercase text-foreground">
            Moderation Queue Clear
          </h2>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Every submitted project has been reviewed. New student builds will
            appear here in FIFO order as they arrive.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/admin/projects"
              className="inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
            >
              Browse All Builds
            </Link>
            <QueuePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalPending={totalPending}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-5", isRefreshing && "opacity-80")}>
      {banner && (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs",
            banner.type === "success"
              ? "border-border bg-card text-foreground"
              : "border-destructive/70 bg-destructive/15 text-foreground"
          )}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="space-y-4">
        {initialProjects.map((project, index) => {
          const isBusy = busyId === project.id;
          const isExpanded = expandedId === project.id;
          const isRejectOpen = rejectingId === project.id;

          return (
            <article
              key={project.id}
              className="overflow-hidden rounded-md border border-border bg-card"
            >
              {/* Main Review Row */}
              <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-12">
                {/* Thumbnail Preview */}
                <div className="md:col-span-4">
                  <Link
                    href={`/p/${project.slug}`}
                    target="_blank"
                    className="group relative block aspect-[16/9] w-full overflow-hidden rounded-sm border border-border bg-background"
                  >
                    <Image
                      src={project.thumbnail_url}
                      alt={project.title}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-2 top-2 rounded-sm border border-border bg-background/90 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </div>

                {/* Metadata & Actions */}
                <div className="flex flex-col justify-between space-y-4 md:col-span-8">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-muted-foreground">
                        <span className="rounded-sm border border-border bg-background px-2 py-0.5 text-foreground">
                          {getUniversityShort(project.university)}
                        </span>
                        <span>{project.category}</span>
                        {project.license && (
                          <>
                            <span>·</span>
                            <span>{project.license}</span>
                          </>
                        )}
                        {project.github_stars > 0 && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Star className="size-3" />
                              {project.github_stars}
                            </span>
                          </>
                        )}
                      </div>

                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatDateTime(project.created_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-medium text-foreground">
                        {project.title}
                      </h2>
                      {project.profiles?.username && (
                        <Link
                          href={`/@${project.profiles.username}`}
                          target="_blank"
                          className="font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          @{project.profiles.username}
                        </Link>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {project.tagline}
                    </p>

                    {/* Quick Verification Links */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {project.repo_url ? (
                        <a
                          href={project.repo_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 font-mono text-[11px] text-foreground transition-colors hover:border-foreground/35"
                        >
                          <GithubIcon className="size-3" />
                          <span>Inspect Repo</span>
                          <ArrowUpRight className="size-3 text-muted-foreground" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 items-center rounded-sm border border-border bg-background px-2.5 font-mono text-[11px] text-muted-foreground">
                          No Public Repo
                        </span>
                      )}

                      {project.live_url && (
                        <a
                          href={project.live_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 font-mono text-[11px] text-foreground transition-colors hover:border-foreground/35"
                        >
                          <ExternalLink className="size-3" />
                          <span>Live Demo</span>
                        </a>
                      )}

                      <Link
                        href={`/p/${project.slug}`}
                        target="_blank"
                        className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground"
                      >
                        <span>Full Preview</span>
                        <ArrowUpRight className="size-3" />
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : project.id)
                        }
                        className="ml-auto inline-flex h-7 items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <span>{isExpanded ? "Hide Notes" : "Read Notes"}</span>
                        {isExpanded ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Decision Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-3.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApprove(project.id)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {isBusy && !isRejectOpen ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Check className="size-3.5" />
                      )}
                      <span>Approve &amp; Publish</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        if (isRejectOpen) {
                          setRejectingId(null);
                          setRejectReason("");
                        } else {
                          setRejectingId(project.id);
                          setRejectReason("");
                        }
                      }}
                      className={cn(
                        "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-4 text-xs font-medium transition-colors disabled:opacity-50",
                        isRejectOpen
                          ? "border-destructive bg-destructive/20 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-destructive/60 hover:text-foreground"
                      )}
                    >
                      <XCircle className="size-3.5" />
                      <span>{isRejectOpen ? "Cancel Reject" : "Reject"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Technical Details Drawer */}
              {isExpanded && (
                <div className="space-y-4 border-t border-border bg-background/50 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
                      Stack:
                    </span>
                    {project.tech_stack.map((tech) => (
                      <TechBadge key={tech} tech={tech} size="sm" clickable />
                    ))}
                  </div>

                  {project.looking_for_contributors && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-foreground">
                        <Users className="size-3 text-primary" />
                        Recruiting:
                      </span>
                      {project.needed_roles.map((role) => (
                        <span
                          key={role}
                          className="rounded-sm bg-secondary px-2 py-0.5 font-mono text-[10px] text-foreground"
                        >
                          {role}
                        </span>
                      ))}
                      {project.contact_channel && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          ({project.contact_channel})
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
                      Submitted Description
                    </p>
                    <p className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-sm border border-border bg-card p-3.5 text-xs leading-relaxed text-muted-foreground">
                      {project.description}
                    </p>
                  </div>
                </div>
              )}

              {/* Inline Rejection Panel with Quick Presets */}
              {isRejectOpen && (
                <div className="space-y-3 border-t border-destructive/40 bg-destructive/10 p-5">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-foreground">
                      Constructive Rejection Note (Shown to Builder)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Select a quick template or write a specific reason so the
                      student knows how to improve and resubmit.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {REJECT_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRejectReason(preset)}
                        className="rounded-sm border border-border bg-background px-2.5 py-1 text-left text-[11px] text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground"
                      >
                        Preset {idx + 1}: {preset.slice(0, 42)}…
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={3}
                    maxLength={500}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Explain what needs to be fixed (minimum 5 characters)..."
                    className="w-full rounded-md border border-border bg-background p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/40 focus:outline-none"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {rejectReason.trim().length}/500 chars
                    </span>
                    <button
                      type="button"
                      disabled={isBusy || rejectReason.trim().length < 5}
                      onClick={() => handleRejectSubmit(project.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-destructive px-4 text-xs font-medium text-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                    >
                      {isBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <XCircle className="size-3.5" />
                      )}
                      <span>Confirm Rejection</span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <QueuePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalPending={totalPending}
      />
    </div>
  );
}

function QueuePagination({
  currentPage,
  totalPages,
  totalPending,
}: {
  currentPage: number;
  totalPages: number;
  totalPending: number;
}) {
  if (totalPages <= 1) return null;

  const pageHref = (page: number) =>
    page > 1 ? `/admin/queue?page=${page}` : "/admin/queue";

  return (
    <nav
      aria-label="Moderation queue pagination"
      className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="font-mono text-[11px] text-muted-foreground">
        Showing page {currentPage} of {totalPages} · {totalPending} pending
      </p>
      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link
            href={pageHref(currentPage - 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-foreground transition-colors hover:bg-accent"
          >
            <ChevronLeft className="size-3.5" />
            Previous
          </Link>
        ) : (
          <span className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground/50">
            <ChevronLeft className="size-3.5" />
            Previous
          </span>
        )}
        {currentPage < totalPages ? (
          <Link
            href={pageHref(currentPage + 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-foreground transition-colors hover:bg-accent"
          >
            Next
            <ChevronRight className="size-3.5" />
          </Link>
        ) : (
          <span className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground/50">
            Next
            <ChevronRight className="size-3.5" />
          </span>
        )}
      </div>
    </nav>
  );
}