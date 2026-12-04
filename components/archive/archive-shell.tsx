"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownWideNarrow, Loader2, SlidersHorizontal, X } from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import {
  buildArchiveHref,
  countActiveFilters,
  type ArchiveFacets,
  type ArchiveFilters,
  type ArchiveSortOption,
} from "@/lib/utils/archive-params";
import { ArchiveFilterPanel } from "@/components/archive/archive-filter-panel";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";

interface ArchiveShellProps {
  filters: ArchiveFilters;
  facets: ArchiveFacets;
  totalMatching: number;
  showingFrom: number;
  showingTo: number;
  children: ReactNode;
}

const SORT_OPTIONS: { value: ArchiveSortOption; label: string }[] = [
  { value: "featured", label: "Curated & Featured" },
  { value: "newest", label: "Newest First" },
  { value: "upvotes", label: "Most Upvoted" },
  { value: "stars", label: "Most GitHub Stars" },
];

export function ArchiveShell({
  filters,
  facets,
  totalMatching,
  showingFrom,
  showingTo,
  children,
}: ArchiveShellProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  const activeCount = countActiveFilters(filters);
  useFocusTrap(drawerRef, mobileDrawerOpen, () => setMobileDrawerOpen(false));

  function navigateWith(overrides: Partial<ArchiveFilters>) {
    const href = buildArchiveHref(filters, overrides);
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  }

  function handleResetAll() {
    startTransition(() => {
      router.push("/archive", { scroll: false });
    });
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* DESKTOP STICKY SIDEBAR (Hidden on mobile/tablet) */}
      <aside className="hidden rounded-md border border-border bg-card p-5 lg:sticky lg:top-24 lg:col-span-3 lg:block">
        <ArchiveFilterPanel
          filters={filters}
          facets={facets}
          isNavigating={isPending}
          onUpdate={navigateWith}
          onResetAll={handleResetAll}
        />
      </aside>

      {/* MOBILE SLIDE-OVER DRAWER */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-filter-dialog-title"
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close archive filters"
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 cursor-default bg-background/80 backdrop-blur-sm"
          />

          {/* Drawer Sheet */}
          <div
            id="archive-filter-drawer"
            ref={drawerRef}
            tabIndex={-1}
            className="relative z-10 flex h-full w-full max-w-xs flex-col border-r border-border bg-card shadow-2xl outline-none"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <span id="archive-filter-dialog-title" className="font-serif text-sm font-medium tracking-[0.14em] uppercase text-foreground">
                Refine Archive
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <ArchiveFilterPanel
                filters={filters}
                facets={facets}
                isNavigating={isPending}
                onUpdate={navigateWith}
                onResetAll={handleResetAll}
              />
            </div>

            <div className="border-t border-border bg-background p-4">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Show {totalMatching} Matching{" "}
                {totalMatching === 1 ? "Build" : "Builds"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RIGHT MAIN CONTENT COLUMN (Toolbar + Active Chips + Grid + Pagination) */}
      <div className="space-y-6 lg:col-span-9">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            {/* Mobile Filter Trigger */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-expanded={mobileDrawerOpen}
              aria-controls="archive-filter-drawer"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent lg:hidden"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Filters</span>
              {activeCount > 0 && (
                <span className="rounded-sm bg-primary px-1.5 py-0.5 font-mono text-[10px] text-primary-foreground">
                  {activeCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              {isPending && (
                <Loader2 className="size-3.5 animate-spin text-foreground" />
              )}
              {totalMatching === 0 ? (
                <span>0 builds found</span>
              ) : (
                <span>
                  Showing{" "}
                  <span className="text-foreground">
                    {showingFrom}–{showingTo}
                  </span>{" "}
                  of <span className="text-foreground">{totalMatching}</span>{" "}
                  builds
                </span>
              )}
            </div>
          </div>

          {/* Sort Select */}
          <div className="flex items-center gap-2">
            <ArrowDownWideNarrow className="hidden size-3.5 text-muted-foreground sm:block" />
            <label htmlFor="archive-sort" className="sr-only">
              Sort projects
            </label>
            <select
              id="archive-sort"
              value={filters.sort}
              onChange={(e) =>
                navigateWith({ sort: e.target.value as ArchiveSortOption })
              }
              className="h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground transition-colors focus:border-foreground/40 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter Chips Strip */}
        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.q && (
              <FilterChip
                label={`Search: "${filters.q}"`}
                onRemove={() => navigateWith({ q: "" })}
              />
            )}
            {filters.uni && (
              <FilterChip
                label={`Campus: ${getUniversityShort(filters.uni)}`}
                onRemove={() => navigateWith({ uni: "" })}
              />
            )}
            {filters.cat && (
              <FilterChip
                label={`Discipline: ${filters.cat}`}
                onRemove={() => navigateWith({ cat: "" })}
              />
            )}
            {filters.role && (
              <FilterChip
                label={`Role: ${filters.role}`}
                onRemove={() => navigateWith({ role: "" })}
              />
            )}
            {filters.contributors && (
              <FilterChip
                label="Seeking Contributors"
                onRemove={() => navigateWith({ contributors: false })}
              />
            )}
            {filters.featured && (
              <FilterChip
                label="Featured Only"
                onRemove={() => navigateWith({ featured: false })}
              />
            )}

            <button
              type="button"
              onClick={handleResetAll}
              className="ml-1 text-xs text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Server-Rendered Project Grid + Pagination */}
        <div
          className={
            isPending
              ? "pointer-events-none opacity-60 transition-opacity"
              : "transition-opacity"
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-foreground">
      <span>{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}