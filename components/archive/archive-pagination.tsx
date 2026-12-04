import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  buildArchiveHref,
  type ArchiveFilters,
} from "@/lib/utils/archive-params";
import { cn } from "@/lib/utils";

interface ArchivePaginationProps {
  filters: ArchiveFilters;
  currentPage: number;
  totalPages: number;
}

function getVisiblePages(
  current: number,
  total: number
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];

  if (current > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (current < total - 2) {
    pages.push("ellipsis");
  }

  pages.push(total);
  return pages;
}

export function ArchivePagination({
  filters,
  currentPage,
  totalPages,
}: ArchivePaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getVisiblePages(currentPage, totalPages);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label="Archive Pagination"
      className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row"
    >
      <p className="font-mono text-xs text-muted-foreground">
        Page <span className="text-foreground">{currentPage}</span> of{" "}
        <span className="text-foreground">{totalPages}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {/* Previous Button */}
        {hasPrev ? (
          <Link
            href={buildArchiveHref(filters, { page: currentPage - 1 })}
            className="inline-flex h-9 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
          >
            <ChevronLeft className="size-3.5" />
            <span>Prev</span>
          </Link>
        ) : (
          <span className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-md border border-border bg-card/40 px-3 text-xs text-muted-foreground/40">
            <ChevronLeft className="size-3.5" />
            <span>Prev</span>
          </span>
        )}

        {/* Page Numbers */}
        <div className="flex items-center gap-1">
          {pages.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="inline-flex size-9 items-center justify-center font-mono text-xs text-muted-foreground/60"
              >
                …
              </span>
            ) : (
              <Link
                key={entry}
                href={buildArchiveHref(filters, { page: entry })}
                aria-current={entry === currentPage ? "page" : undefined}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-md border font-mono text-xs transition-colors",
                  entry === currentPage
                    ? "border-primary bg-primary font-medium text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                )}
              >
                {entry}
              </Link>
            )
          )}
        </div>

        {/* Next Button */}
        {hasNext ? (
          <Link
            href={buildArchiveHref(filters, { page: currentPage + 1 })}
            className="inline-flex h-9 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
          >
            <span>Next</span>
            <ChevronRight className="size-3.5" />
          </Link>
        ) : (
          <span className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-md border border-border bg-card/40 px-3 text-xs text-muted-foreground/40">
            <span>Next</span>
            <ChevronRight className="size-3.5" />
          </span>
        )}
      </div>
    </nav>
  );
}