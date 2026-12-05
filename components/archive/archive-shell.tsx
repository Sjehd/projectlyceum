"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownWideNarrow,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import {
  buildArchiveHref,
  countActiveFilters,
  countDrawerFilters,
  type ArchiveFacets,
  type ArchiveFilters,
  type ArchiveSortOption,
} from "@/lib/utils/archive-params";
import { ArchiveFilterPanel } from "@/components/archive/archive-filter-panel";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { SelectMenu } from "@/components/ui/select-menu";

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  const activeCount = countActiveFilters(filters);
  const drawerFilterCount = countDrawerFilters(filters);
  useFocusTrap(drawerRef, drawerOpen, () => setDrawerOpen(false));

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
    <div className="space-y-6">
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-filter-dialog-title"
        >
          <button
            type="button"
            aria-label="Close archive filters"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 cursor-default bg-background/80 backdrop-blur-sm"
          />

          <div
            id="archive-filter-drawer"
            ref={drawerRef}
            tabIndex={-1}
            className="relative z-10 ml-auto flex h-full w-full max-w-sm flex-col border-l border-border bg-card outline-none"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <span
                id="archive-filter-dialog-title"
                className="font-serif text-sm font-medium tracking-[0.14em] uppercase text-foreground"
              >
                Refine Archive
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Show {totalMatching} Matching{" "}
                {totalMatching === 1 ? "Build" : "Builds"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-card px-4 py-3">
        <div className="flex min-w-[210px] items-center gap-2 font-mono text-xs text-muted-foreground">
          {isPending && (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-foreground" />
          )}
          {totalMatching === 0 ? (
            <span>0 builds found</span>
          ) : (
            <span>
              Showing{" "}
              <span className="text-foreground">
                {showingFrom}-{showingTo}
              </span>{" "}
              of <span className="text-foreground">{totalMatching}</span> builds
            </span>
          )}
        </div>

        <ArchiveSearch
          key={filters.q}
          query={filters.q}
          onSearch={(query) => navigateWith({ q: query })}
        />

        <div className="ml-auto flex items-center gap-2">
          <ArrowDownWideNarrow className="hidden size-3.5 text-muted-foreground sm:block" />
          <SelectMenu
            id="archive-sort"
            value={filters.sort}
            onChange={(value) =>
              navigateWith({ sort: value as ArchiveSortOption })
            }
            options={SORT_OPTIONS}
            ariaLabel="Sort projects"
            icon={<ArrowDownWideNarrow className="size-3.5 text-muted-foreground" />}
            size="sm"
            align="right"
            className="min-w-[190px]"
          />

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="archive-filter-drawer"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <SlidersHorizontal className="size-3.5" />
            <span>Filters</span>
            {drawerFilterCount > 0 && (
              <span className="rounded-sm bg-primary px-1.5 py-0.5 font-mono text-[10px] text-primary-foreground">
                {drawerFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.q && (
            <FilterChip
              label={`Search: "${filters.q}"`}
              onRemove={() => navigateWith({ q: "" })}
            />
          )}
          {filters.tech && (
            <FilterChip
              label={`Tech: ${filters.tech}`}
              onRemove={() => navigateWith({ tech: "" })}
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
            className="ml-1 text-xs text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            Clear all
          </button>
        </div>
      )}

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
  );
}

function ArchiveSearch({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (query: string) => void;
}) {
  const [draft, setDraft] = useState(query);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(draft.trim());
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative order-3 w-full sm:order-none sm:w-[min(18rem,32vw)]"
    >
      <label htmlFor="archive-toolbar-search" className="sr-only">
        Search the archive
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        id="archive-toolbar-search"
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search the archive..."
        className="h-9 w-full rounded-md border border-border bg-background pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
      {draft && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setDraft("");
            if (query) onSearch("");
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <X className="size-3.5" />
        </button>
      )}
    </form>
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
        className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
