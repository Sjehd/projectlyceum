"use client";

import { RotateCcw, Sparkles, Users } from "lucide-react";
import {
  CONTRIBUTOR_ROLES,
  PROJECT_CATEGORIES,
  UNIVERSITIES,
} from "@/config/constants";
import {
  countDrawerFilters,
  type ArchiveFacets,
  type ArchiveFilters,
} from "@/lib/utils/archive-params";
import { cn } from "@/lib/utils";
import { TechBadge } from "@/components/ui/tech-badge";

interface ArchiveFilterPanelProps {
  filters: ArchiveFilters;
  facets: ArchiveFacets;
  isNavigating: boolean;
  onUpdate: (overrides: Partial<ArchiveFilters>) => void;
  onResetAll: () => void;
}

export function ArchiveFilterPanel({
  filters,
  facets,
  isNavigating,
  onUpdate,
  onResetAll,
}: ArchiveFilterPanelProps) {
  const activeCount = countDrawerFilters(filters);
  const popularTech = [
    "Next.js",
    "React",
    "TypeScript",
    "Python",
    "Laravel",
    "Rust",
    "PostgreSQL",
    "Supabase",
    "Tailwind CSS",
    "Docker",
  ];

  return (
    <div
      className={cn(
        "space-y-6 transition-opacity",
        isNavigating && "opacity-75"
      )}
    >
      {/* Header & Reset */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
          Filters {activeCount > 0 ? `(${activeCount})` : ""}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="space-y-2 border-b border-border pb-5">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
          Popular Stack
        </p>
        <div className="flex flex-wrap gap-1.5">
          {popularTech.map((tech) => (
            <button
              key={tech}
              type="button"
              onClick={() =>
                onUpdate({ tech: filters.tech === tech ? "" : tech })
              }
              className="rounded-sm"
            >
              <TechBadge
                tech={tech}
                size="sm"
              />
            </button>
          ))}
        </div>
      </div>

      {/* 1. Quick Status Toggles */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
          Status
        </p>

        <button
          type="button"
          onClick={() => onUpdate({ contributors: !filters.contributors })}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs transition-colors",
            filters.contributors
              ? "border-primary bg-primary text-primary-foreground font-medium"
              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Users className="size-3.5" />
            <span>Seeking Contributors</span>
          </span>
          <span
            className={cn(
              "font-mono text-[11px]",
              filters.contributors
                ? "text-primary-foreground/80"
                : "text-muted-foreground/70"
            )}
          >
            {facets.contributorsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ featured: !filters.featured })}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs transition-colors",
            filters.featured
              ? "border-primary bg-primary text-primary-foreground font-medium"
              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="size-3.5" />
            <span>Featured Only</span>
          </span>
          <span
            className={cn(
              "font-mono text-[11px]",
              filters.featured
                ? "text-primary-foreground/80"
                : "text-muted-foreground/70"
            )}
          >
            {facets.featuredCount}
          </span>
        </button>
      </div>

      {/* 3. Discipline / Category */}
      <div className="space-y-2 border-t border-border pt-5">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
          Discipline
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onUpdate({ cat: "" })}
            className={cn(
              "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
              filters.cat === ""
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            <span>All Disciplines</span>
            <span className="font-mono text-[11px] text-muted-foreground/70">
              {facets.totalApproved}
            </span>
          </button>

          {PROJECT_CATEGORIES.map((category) => {
            const count = facets.byCategory[category] ?? 0;
            const active = filters.cat === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onUpdate({ cat: active ? "" : category })}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                  active
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                <span className="truncate">{category}</span>
                <span className="font-mono text-[11px] text-muted-foreground/70">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. University / Institution */}
      <div className="space-y-2 border-t border-border pt-5">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
          University &amp; Track
        </p>
        <div className="max-h-60 space-y-1 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onUpdate({ uni: "" })}
            className={cn(
              "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
              filters.uni === ""
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            <span>All Campuses</span>
            <span className="font-mono text-[11px] text-muted-foreground/70">
              {facets.totalApproved}
            </span>
          </button>

          {UNIVERSITIES.map((uni) => {
            const count = facets.byUniversity[uni.id] ?? 0;
            const active = filters.uni === uni.id;
            return (
              <button
                key={uni.id}
                type="button"
                onClick={() => onUpdate({ uni: active ? "" : uni.id })}
                title={uni.label}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors",
                  active
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                <span className="truncate">{uni.short}</span>
                <span className="font-mono text-[11px] text-muted-foreground/70">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Needed Contributor Roles */}
      <div className="space-y-2.5 border-t border-border pt-5">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
          Needed Roles
        </p>
        <div className="flex flex-wrap gap-1.5">
          {CONTRIBUTOR_ROLES.map((role) => {
            const active = filters.role === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => onUpdate({ role: active ? "" : role })}
                className={cn(
                  "rounded-sm border px-2 py-1 font-mono text-[10px] transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground font-medium"
                    : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                )}
              >
                {role}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}