"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronUp,
  Clock,
  FolderGit2,
  Plus,
  Users,
  XCircle,
} from "lucide-react";
import { ProjectCard } from "@/components/archive/project-card";
import { getUniversityShort } from "@/config/constants";
import type { ProjectCardItem } from "@/types/database";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/format-date";

type ProfileTab = "published" | "collaborations" | "upvoted" | "queue";

interface ProfileProjectsTabsProps {
  username: string;
  isOwner: boolean;
  canViewUpvoted: boolean;
  canViewQueue: boolean;
  approvedCount: number;
  queueCount: number;
  upvotedCount: number;
  approvedProjects: ProjectCardItem[];
  queueProjects: ProjectCardItem[];
  upvotedProjects: ProjectCardItem[];
}

export function ProfileProjectsTabs({
  username,
  isOwner,
  canViewUpvoted,
  canViewQueue,
  approvedCount,
  queueCount,
  upvotedCount,
  approvedProjects,
  queueProjects,
  upvotedProjects,
}: ProfileProjectsTabsProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("published");

  const collaborationProjects = approvedProjects.filter(
    (p) => p.looking_for_contributors
  );

  const tabs: Array<{
    id: ProfileTab;
    label: string;
    count: number;
    visible: boolean;
  }> = [
    {
      id: "published",
      label: "Published Builds",
      count: approvedCount,
      visible: true,
    },
    {
      id: "collaborations",
      label: "Seeking Contributors",
      count: collaborationProjects.length,
      visible: true,
    },
    {
      id: "upvoted",
      label: "Upvoted",
      count: upvotedCount,
      visible: canViewUpvoted,
    },
    {
      id: "queue",
      label: "Pending & Revisions",
      count: queueCount,
      visible: canViewQueue,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Architectural Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs
            .filter((t) => t.visible)
            .map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-sm px-1.5 py-0.5 font-mono text-[10px]",
                      active
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "border border-border bg-background text-muted-foreground"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
        </div>

        {isOwner && (
          <Link
            href="/submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
          >
            <Plus className="size-3.5" />
            <span>New Submission</span>
          </Link>
        )}
      </div>

      {/* TAB 1: PUBLISHED BUILDS */}
      {activeTab === "published" && (
        <>
          {approvedProjects.length === 0 ? (
            <EmptyTabState
              icon={<FolderGit2 className="size-5 text-muted-foreground" />}
              title={
                isOwner
                  ? "No Published Builds Yet"
                  : `@${username} Hasn't Published Yet`
              }
              description={
                isOwner
                  ? "Ship your first open-source project to populate your public builder archive."
                  : "Check back later as this builder ships new open-source projects to the Lyceum."
              }
              action={
                isOwner ? (
                  <Link
                    href="/submit"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    <Plus className="size-3.5" />
                    <span>Submit Your First Project</span>
                  </Link>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {approvedCount > approvedProjects.length && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  Showing the latest {approvedProjects.length} of {approvedCount} published builds.
                </p>
              )}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {approvedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: OPEN COLLABORATIONS */}
      {activeTab === "collaborations" && (
        <>
          {collaborationProjects.length === 0 ? (
            <EmptyTabState
              icon={<Users className="size-5 text-muted-foreground" />}
              title="No Open Collaborations"
              description={`@${username} currently has no published builds actively recruiting contributors.`}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {collaborationProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 3: UPVOTED BUILDS */}
      {activeTab === "upvoted" && (
        <>
          {upvotedProjects.length === 0 ? (
            <EmptyTabState
              icon={<ChevronUp className="size-5 text-muted-foreground" />}
              title="No Upvoted Builds Yet"
              description={`Builds that @${username} supports across the Lyceum archive will appear here.`}
              action={
                isOwner ? (
                  <Link
                    href="/archive"
                    className="inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Explore The Archive
                  </Link>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {upvotedCount > upvotedProjects.length && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  Showing the latest {upvotedProjects.length} of {upvotedCount} upvoted builds.
                </p>
              )}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {upvotedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 4: OWNER / STAFF MODERATION QUEUE */}
      {activeTab === "queue" && canViewQueue && (
        <>
          {queueProjects.length === 0 ? (
            <EmptyTabState
              icon={<Clock className="size-5 text-muted-foreground" />}
              title="Moderation Queue Clear"
              description="You have no pending or revision-needed submissions right now."
            />
          ) : (
            <div className="space-y-3">
              {queueCount > queueProjects.length && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  Showing the latest {queueProjects.length} of {queueCount} submissions.
                </p>
              )}
              <p className="font-mono text-[11px] text-muted-foreground">
                Private view — only visible to{" "}
                {isOwner ? "you and Lyceum maintainers" : "BDFL staff"}.
              </p>

              <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
                {queueProjects.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px] uppercase">
                          {item.moderation_status === "rejected" ? (
                            <>
                              <XCircle className="size-3 text-red-400" />
                              <span className="text-red-400">
                                Needs Revision
                              </span>
                            </>
                          ) : (
                            <>
                              <Clock className="size-3 text-muted-foreground" />
                              <span className="text-foreground">
                                Pending Review
                              </span>
                            </>
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {getUniversityShort(item.university)} ·{" "}
                          {item.category} · {formatDate(item.created_at)}
                        </span>
                      </div>

                      <Link
                        href={`/p/${item.slug}`}
                        className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {item.title}
                      </Link>

                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {item.tagline}
                      </p>

                      {item.moderation_status === "rejected" &&
                        item.rejection_reason && (
                          <p className="rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-1.5 text-xs text-foreground">
                            Reviewer Note: {item.rejection_reason}
                          </p>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isOwner && (
                        <Link
                          href={`/p/${item.slug}/edit`}
                          className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                        >
                          {item.moderation_status === "rejected"
                            ? "Edit & Resubmit"
                            : "Edit"}
                        </Link>
                      )}
                      <Link
                        href={`/p/${item.slug}`}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                      >
                        <span>Preview</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function EmptyTabState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-border bg-card px-6 py-16 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
        {icon}
      </div>
      <h3 className="font-serif text-base font-medium tracking-[0.06em] uppercase text-foreground">
        {title}
      </h3>
      <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}