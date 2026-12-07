"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  FolderGit2,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Undo2,
  X,
  XCircle,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import {
  approveProjectAction,
  deleteProjectPermanentlyAction,
  moveProjectToPendingAction,
  toggleFeatureProjectAction,
} from "@/app/admin/actions";
import type { ProjectCardItem } from "@/types/database";
import { formatDate } from "@/lib/utils/format-date";
import { cn } from "@/lib/utils";

export type AdminProjectFilterStatus =
  | "all"
  | "approved"
  | "pending"
  | "rejected"
  | "featured";

interface ProjectsManagerProps {
  projects: ProjectCardItem[];
  isAdmin: boolean;
  currentStatus: AdminProjectFilterStatus;
  currentQuery: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

const STATUS_TABS: Array<{ id: AdminProjectFilterStatus; label: string }> = [
  { id: "all", label: "All Builds" },
  { id: "approved", label: "Live" },
  { id: "featured", label: "Featured" },
  { id: "pending", label: "Pending" },
  { id: "rejected", label: "Rejected" },
];

function buildProjectsHref(
  status: AdminProjectFilterStatus,
  q: string,
  page: number
): string {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (q.trim()) params.set("q", q.trim());
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/projects?${qs}` : "/admin/projects";
}

export function ProjectsManager({
  projects,
  isAdmin,
  currentStatus,
  currentQuery,
  currentPage,
  totalPages,
  totalCount,
}: ProjectsManagerProps) {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();

  const [searchState, setSearchState] = useState({
    query: currentQuery,
    draft: currentQuery,
  });
  if (searchState.query !== currentQuery) {
    setSearchState({ query: currentQuery, draft: currentQuery });
  }
  const searchDraft = searchState.draft;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function navigateTo(
    status: AdminProjectFilterStatus,
    q: string,
    page: number
  ) {
    startTransition(() => {
      router.push(buildProjectsHref(status, q, page), { scroll: false });
    });
  }

  async function runAction(
    projectId: string,
    fn: () => Promise<{ success: boolean; message?: string; error?: string }>
  ) {
    setBanner(null);
    setBusyId(projectId);
    try {
      const result = await fn();
      if (!result.success) {
        setBanner({
          type: "error",
          text: result.error || "Action failed.",
        });
        return;
      }
      setConfirmDeleteId(null);
      setBanner({
        type: "success",
        text: result.message || "Updated successfully.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setBanner({
        type: "error",
        text: "Action failed. Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Status Tabs + Search Bar */}
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = currentStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTo(tab.id, searchDraft, 1)}
                className={cn(
                  "h-8 rounded-md border px-3 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-background hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(currentStatus, searchDraft, 1);
          }}
          className="relative w-full sm:w-64"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchDraft}
            onChange={(e) =>
              setSearchState({ query: currentQuery, draft: e.target.value })
            }
            placeholder="Search title or slug..."
            className="h-9 w-full rounded-md border border-border bg-background pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/40 focus:outline-none"
          />
          {searchDraft && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchState({ query: currentQuery, draft: "" });
                navigateTo(currentStatus, "", 1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </form>
      </div>

      {/* Feedback Banner */}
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
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Results List */}
      <div
        className={cn(
          "overflow-hidden rounded-md border border-border bg-card transition-opacity",
          isNavigating && "opacity-60"
        )}
      >
        <div className="flex items-center justify-between border-b border-border bg-background/50 px-5 py-3 font-mono text-[11px] text-muted-foreground">
          <span>
            {totalCount} matching {totalCount === 1 ? "build" : "builds"}
          </span>
          {!isAdmin && (
            <span>Hard delete restricted to Admin</span>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-background">
              <FolderGit2 className="size-4 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No Builds Match This View
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try switching status filters or clearing the search term.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {projects.map((project) => {
              const isBusy = busyId === project.id;
              const isConfirmingDelete = confirmDeleteId === project.id;

              return (
                <div key={project.id} className="p-5 space-y-3">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    {/* Left: Thumb + Info */}
                    <div className="flex min-w-0 items-start gap-3.5">
                      <Link
                        href={`/p/${project.slug}`}
                        target="_blank"
                        className="relative hidden aspect-[16/9] w-24 shrink-0 overflow-hidden rounded-sm border border-border bg-background sm:block"
                      >
                        <Image
                          src={project.thumbnail_url}
                          alt={project.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </Link>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill
                            status={project.moderation_status}
                            featured={project.is_featured}
                          />
                          <span className="font-mono text-[10px] uppercase text-muted-foreground">
                            {getUniversityShort(project.university)} ·{" "}
                            {project.category}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground/70">
                            · {formatDate(project.created_at)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/p/${project.slug}`}
                            target="_blank"
                            className="truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                          >
                            {project.title}
                          </Link>
                          <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted-foreground">
                          {project.profiles?.username && (
                            <Link
                              href={`/@${project.profiles.username}`}
                              target="_blank"
                              className="hover:text-foreground"
                            >
                              @{project.profiles.username}
                            </Link>
                          )}
                          <span className="inline-flex items-center gap-0.5">
                            <ChevronUp className="size-3" />
                            {project.upvote_count}
                          </span>
                          <span className="truncate text-muted-foreground/70">
                            /p/{project.slug}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Governance Action Controls */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {project.is_approved ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(project.id, () =>
                                toggleFeatureProjectAction(
                                  project.id,
                                  !project.is_featured
                                )
                              )
                            }
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors disabled:opacity-50",
                              project.is_featured
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                            )}
                          >
                            {isBusy ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Sparkles className="size-3" />
                            )}
                            <span>
                              {project.is_featured ? "Featured" : "Feature"}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(project.id, () =>
                                moveProjectToPendingAction(project.id)
                              )
                            }
                            title="Move back to pending queue"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                          >
                            <Undo2 className="size-3" />
                            <span>Unpublish</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(project.id, () =>
                              approveProjectAction(project.id)
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Check className="size-3" />
                          )}
                          <span>Approve</span>
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmDeleteId(
                              isConfirmingDelete ? null : project.id
                            )
                          }
                          title="Permanently delete project (Admin only)"
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-md border transition-colors disabled:opacity-50",
                            isConfirmingDelete
                              ? "border-destructive bg-destructive text-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-destructive/70 hover:text-red-400"
                          )}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* BDFL Two-Step Permanent Delete Confirmation */}
                  {isAdmin && isConfirmingDelete && (
                    <div className="flex flex-col gap-3 rounded-md border border-destructive/60 bg-destructive/15 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-foreground">
                        Permanently delete{" "}
                        <span className="font-semibold">{project.title}</span>{" "}
                        and its hosted WebP thumbnail? This cannot be undone.
                      </p>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground hover:text-foreground"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(project.id, () =>
                              deleteProjectPermanentlyAction(project.id)
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-destructive px-3 text-xs font-medium text-foreground hover:opacity-90 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Trash2 className="size-3" />
                          )}
                          <span>Delete Permanently</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
          <span className="font-mono text-muted-foreground">
            Page <span className="text-foreground">{currentPage}</span> of{" "}
            <span className="text-foreground">{totalPages}</span>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || isNavigating}
              onClick={() =>
                navigateTo(currentStatus, currentQuery, currentPage - 1)
              }
              className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs text-foreground transition-colors hover:bg-accent disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages || isNavigating}
              onClick={() =>
                navigateTo(currentStatus, currentQuery, currentPage + 1)
              }
              className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs text-foreground transition-colors hover:bg-accent disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({
  status,
  featured,
}: {
  status: string;
  featured: boolean;
}) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase text-foreground">
        {featured ? (
          <Sparkles className="size-2.5 text-primary" />
        ) : (
          <span className="size-1.5 rounded-full bg-primary" />
        )}
        <span>{featured ? "Featured" : "Live"}</span>
      </span>
    );
  }

  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-destructive/50 bg-destructive/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-red-400">
        <XCircle className="size-2.5" />
        <span>Rejected</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
      <Clock className="size-2.5" />
      <span>Pending</span>
    </span>
  );
}