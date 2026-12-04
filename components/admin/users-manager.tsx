"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import { updateUserRoleAction } from "@/app/admin/actions";
import type { Profile, UserRole } from "@/types/database";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/format-date";

export type AdminUserRoleFilter = "all" | UserRole;

export interface ProfileWithBuildCount extends Profile {
  build_count: number;
}

interface UsersManagerProps {
  profiles: ProfileWithBuildCount[];
  currentAdminId: string;
  currentRoleFilter: AdminUserRoleFilter;
  currentQuery: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

const ROLE_TABS: Array<{ id: AdminUserRoleFilter; label: string }> = [
  { id: "all", label: "All Builders" },
  { id: "admin", label: "BDFL Admins" },
  { id: "moderator", label: "Moderators" },
  { id: "builder", label: "Builders" },
];

function buildUsersHref(
  role: AdminUserRoleFilter,
  q: string,
  page: number
): string {
  const params = new URLSearchParams();
  if (role !== "all") params.set("role", role);
  if (q.trim()) params.set("q", q.trim());
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/users?${qs}` : "/admin/users";
}

export function UsersManager({
  profiles,
  currentAdminId,
  currentRoleFilter,
  currentQuery,
  currentPage,
  totalPages,
  totalCount,
}: UsersManagerProps) {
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
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function navigateTo(role: AdminUserRoleFilter, q: string, page: number) {
    startTransition(() => {
      router.push(buildUsersHref(role, q, page), { scroll: false });
    });
  }

  async function handleRoleChange(
    userId: string,
    newRole: "builder" | "moderator"
  ) {
    setBanner(null);
    setBusyId(userId);

    try {
      const result = await updateUserRoleAction(userId, newRole);
      if (!result.success) {
        setBanner({
          type: "error",
          text: result.error || "Could not update role.",
        });
        return;
      }

      setBanner({
        type: "success",
        text: result.message || "Role updated.",
      });

      startTransition(() => {
        router.refresh();
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_TABS.map((tab) => {
            const active = currentRoleFilter === tab.id;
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
            navigateTo(currentRoleFilter, searchDraft, 1);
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
            placeholder="Search @username or name..."
            className="h-9 w-full rounded-md border border-border bg-background pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/40 focus:outline-none"
          />
          {searchDraft && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchState({ query: currentQuery, draft: "" });
                navigateTo(currentRoleFilter, "", 1);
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

      {/* User Directory */}
      <div
        className={cn(
          "overflow-hidden rounded-md border border-border bg-card transition-opacity",
          isNavigating && "opacity-60"
        )}
      >
        <div className="flex items-center justify-between border-b border-border bg-background/50 px-5 py-3 font-mono text-[11px] text-muted-foreground">
          <span>
            {totalCount} registered {totalCount === 1 ? "builder" : "builders"}
          </span>
          <span>BDFL Governance Control</span>
        </div>

        {profiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-background">
              <Users className="size-4 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No Builders Found
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjust your search query or role filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {profiles.map((profile) => {
              const isBusy = busyId === profile.id;
              const isSelf = profile.id === currentAdminId;
              const displayName = profile.full_name || profile.username;
              const initials = displayName.slice(0, 2).toUpperCase();

              return (
                <div
                  key={profile.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  {/* Identity */}
                  <div className="flex min-w-0 items-center gap-3.5">
                    {profile.avatar_url ? (
                      <Image
                        src={profile.avatar_url}
                        alt={displayName}
                        width={40}
                        height={40}
                        unoptimized
                        className="size-10 shrink-0 rounded-md border border-border object-cover"
                      />
                    ) : (
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-background font-mono text-xs font-medium text-foreground">
                        {initials}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/@${profile.username}`}
                          target="_blank"
                          className="truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                        >
                          {displayName}
                        </Link>
                        <RoleBadge role={profile.role} />
                        {isSelf && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-muted-foreground">
                        <Link
                          href={`/@${profile.username}`}
                          target="_blank"
                          className="transition-colors hover:text-foreground"
                        >
                          @{profile.username}
                        </Link>
                        <span>·</span>
                        <span>{getUniversityShort(profile.university)}</span>
                        <span>·</span>
                        <span>
                          {profile.build_count}{" "}
                          {profile.build_count === 1 ? "build" : "builds"}
                        </span>
                        <span>·</span>
                        <span>Joined {formatDate(profile.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Role Assignment Controls */}
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/@${profile.username}`}
                      target="_blank"
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      <span>Profile</span>
                      <ArrowUpRight className="size-3" />
                    </Link>

                    {profile.role === "admin" ? (
                      <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 font-mono text-[11px] text-muted-foreground">
                        <ShieldCheck className="size-3.5 text-primary" />
                        <span>Protected</span>
                      </span>
                    ) : profile.role === "moderator" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRoleChange(profile.id, "builder")}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/60 hover:text-foreground disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <ShieldOff className="size-3.5" />
                        )}
                        <span>Revoke Moderator</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleRoleChange(profile.id, "moderator")
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/35 hover:bg-accent disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <UserCheck className="size-3.5" />
                        )}
                        <span>Make Moderator</span>
                      </button>
                    )}
                  </div>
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
            <button
              type="button"
              disabled={currentPage <= 1 || isNavigating}
              onClick={() =>
                navigateTo(currentRoleFilter, currentQuery, currentPage - 1)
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
                navigateTo(currentRoleFilter, currentQuery, currentPage + 1)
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

function RoleBadge({ role }: { role: UserRole }) {
  if (role === "admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-primary px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-primary-foreground">
        <ShieldCheck className="size-2.5" />
        <span>BDFL Admin</span>
      </span>
    );
  }

  if (role === "moderator") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-foreground/30 bg-secondary px-1.5 py-0.5 font-mono text-[10px] uppercase text-foreground">
        <Shield className="size-2.5" />
        <span>Moderator</span>
      </span>
    );
  }

  return (
    <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
      Builder
    </span>
  );
}