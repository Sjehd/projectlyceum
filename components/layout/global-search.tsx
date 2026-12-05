"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronUp,
  FolderGit2,
  Loader2,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import type {
  GlobalSearchResponse,
  SearchBuilderHit,
  SearchProjectHit,
} from "@/app/api/search/route";
import { cn } from "@/lib/utils";

interface GlobalSearchProps {
  variant: "bar" | "icon";
  className?: string;
}

type ResultEntry =
  | { kind: "project"; href: string; item: SearchProjectHit }
  | { kind: "builder"; href: string; item: SearchBuilderHit };

const EMPTY_RESULTS: GlobalSearchResponse = {
  projects: [],
  builders: [],
};

export function GlobalSearch({ variant, className }: GlobalSearchProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<GlobalSearchResponse>(EMPTY_RESULTS);
  const [activeIndex, setActiveIndex] = useState(0);

  function closeModal() {
    setOpen(false);
    setQuery("");
    setResults(EMPTY_RESULTS);
    setLoading(false);
    setErrorMsg(null);
    setActiveIndex(0);
  }

  function openModal() {
    setOpen(true);
    setActiveIndex(0);
  }

  useFocusTrap(dialogRef, open, closeModal);

  // Global Cmd+K / Ctrl+K shortcut (only attached on desktop bar instance to avoid duplicate listeners)
  useEffect(() => {
    if (variant !== "bar") return;

    function onGlobalKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen((prev) => {
          if (prev) {
            setQuery("");
            setResults(EMPTY_RESULTS);
            setLoading(false);
            setErrorMsg(null);
            setActiveIndex(0);
            return false;
          }
          setActiveIndex(0);
          return true;
        });
      }
    }

    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [variant]);

  // Focus input when opened
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Debounced live search (only calls setState inside async callbacks — 100% React 19 lint compliant)
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    const cleaned = trimmed.replace(/^@+/, "");
    if (trimmed.length < 2 && cleaned.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error("Search unavailable");
        }
        const data = (await res.json()) as GlobalSearchResponse;
        setResults({
          projects: Array.isArray(data.projects) ? data.projects : [],
          builders: Array.isArray(data.builders) ? data.builders : [],
        });
        setErrorMsg(null);
        setActiveIndex(0);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setErrorMsg("Search is temporarily unavailable. Try Archive filters.");
        setResults(EMPTY_RESULTS);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const flatEntries = useMemo<ResultEntry[]>(() => {
    return [
      ...results.projects.map(
        (item): ResultEntry => ({
          kind: "project",
          href: `/p/${item.slug}`,
          item,
        })
      ),
      ...results.builders.map(
        (item): ResultEntry => ({
          kind: "builder",
          href: `/@${item.username}`,
          item,
        })
      ),
    ];
  }, [results]);

  function handleQueryChange(value: string) {
    setQuery(value);
    setErrorMsg(null);
    const trimmed = value.trim();
    const cleaned = trimmed.replace(/^@+/, "");
    if (trimmed.length < 2 && cleaned.length < 2) {
      setResults(EMPTY_RESULTS);
      setLoading(false);
      setActiveIndex(0);
    } else {
      setLoading(true);
    }
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      if (flatEntries.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatEntries.length);
    } else if (event.key === "ArrowUp") {
      if (flatEntries.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) =>
        prev === 0 ? flatEntries.length - 1 : prev - 1
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const selected = flatEntries[activeIndex];
      if (selected) {
        const target = selected.href;
        closeModal();
        router.push(target);
      } else if (query.trim().length > 0) {
        const archiveHref = `/archive?q=${encodeURIComponent(query.trim())}`;
        closeModal();
        router.push(archiveHref);
      }
    }
  }

  const trimmedQuery = query.trim();
  const hasMinChars =
    trimmedQuery.length >= 2 || trimmedQuery.replace(/^@+/, "").length >= 2;
  const hasResults = flatEntries.length > 0;

  return (
    <>
      {variant === "bar" ? (
        <button
          type="button"
          onClick={openModal}
          aria-label="Search projects and builders"
          className={cn(
            "group flex h-9 w-full max-w-65 items-center justify-between gap-2 rounded-md border border-border bg-card/80 px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring lg:max-w-[300px]",
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
            <span className="truncate">Search projects &amp; builders...</span>
          </span>
          <kbd className="hidden shrink-0 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground xl:inline-block">
            ⌘K
          </kbd>
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          aria-label="Search projects and builders"
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            className
          )}
        >
          <Search className="size-4" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-70 flex items-start justify-center px-3 pt-16 sm:px-4 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-labelledby="global-search-title"
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close search"
            onClick={closeModal}
            className="fixed inset-0 cursor-default bg-background/80 backdrop-blur-sm"
          />

          {/* Command Palette Surface */}
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="relative z-10 flex max-h-[78vh] w-full max-w-xl flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xl outline-none"
          >
            <h2 id="global-search-title" className="sr-only">
              Search Project Lyceum
            </h2>

            {/* Search Input Bar */}
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              {loading ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-foreground" />
              ) : (
                <Search className="size-4 shrink-0 text-muted-foreground" />
              )}

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search projects, tech stack, or @username..."
                aria-label="Search projects and builders"
                className="h-7 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus-visible:ring-0"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => handleQueryChange("")}
                  aria-label="Clear search query"
                  className="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close search modal"
                className="inline-flex h-6 items-center rounded-sm border border-border bg-background px-1.5 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                ESC
              </button>
            </div>

            {/* Results Body */}
            <div className="flex-1 overflow-y-auto p-3">
              {errorMsg ? (
                <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                  {errorMsg}
                </div>
              ) : !hasMinChars ? (
                <div className="space-y-3 p-2">
                  <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                    Quick Navigation
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <Link
                      href="/archive"
                      onClick={closeModal}
                      className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2.5 text-xs text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FolderGit2 className="size-3.5 text-muted-foreground" />
                        <span>Browse All Builds</span>
                      </span>
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                    </Link>
                    <Link
                      href="/archive?contributors=1"
                      onClick={closeModal}
                      className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2.5 text-xs text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                    >
                      <span className="inline-flex items-center gap-2">
                        <User className="size-3.5 text-muted-foreground" />
                        <span>Seeking Contributors</span>
                      </span>
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                    </Link>
                  </div>
                  <p className="pt-1 text-[11px] text-muted-foreground">
                    Type at least 2 characters to search verified builds and
                    Sri Lankan student builders.
                  </p>
                </div>
              ) : loading && !hasResults ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  <span>Searching archive &amp; builders...</span>
                </div>
              ) : !hasResults ? (
                <div className="px-4 py-10 text-center space-y-3">
                  <p className="text-sm font-medium text-foreground">
                    No direct matches for &ldquo;{trimmedQuery}&rdquo;
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try searching the full archive with campus or discipline
                    filters.
                  </p>
                  <Link
                    href={`/archive?q=${encodeURIComponent(trimmedQuery)}`}
                    onClick={closeModal}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                  >
                    <span>Search in Archive</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Projects Group */}
                  {results.projects.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                        Projects ({results.projects.length})
                      </p>
                      {results.projects.map((project, idx) => {
                        const isActive = activeIndex === idx;
                        return (
                          <Link
                            key={project.id}
                            href={`/p/${project.slug}`}
                            onClick={closeModal}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={cn(
                              "flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors",
                              isActive
                                ? "border-foreground/30 bg-secondary text-foreground"
                                : "border-transparent bg-transparent text-foreground hover:bg-background/80"
                            )}
                          >
                            <div className="relative h-9 w-16 shrink-0 overflow-hidden rounded-sm border border-border bg-background">
                              <Image
                                src={project.thumbnail_url}
                                alt={project.title}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-xs font-medium text-foreground">
                                  {project.title}
                                </p>
                                <span className="shrink-0 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted-foreground">
                                  {getUniversityShort(project.university)}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                {project.tagline}
                              </p>
                            </div>
                            <span className="hidden shrink-0 items-center gap-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
                              <ChevronUp className="size-3" />
                              {project.upvote_count}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {/* Builders / Users Group */}
                  {results.builders.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                        Builders ({results.builders.length})
                      </p>
                      {results.builders.map((builder, idx) => {
                        const globalIdx = results.projects.length + idx;
                        const isActive = activeIndex === globalIdx;
                        const displayName =
                          builder.full_name || builder.username;
                        const initials = displayName.slice(0, 2).toUpperCase();

                        return (
                          <Link
                            key={builder.id}
                            href={`/@${builder.username}`}
                            onClick={closeModal}
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            className={cn(
                              "flex items-center gap-3 rounded-md border px-3 py-2 transition-colors",
                              isActive
                                ? "border-foreground/30 bg-secondary text-foreground"
                                : "border-transparent bg-transparent text-foreground hover:bg-background/80"
                            )}
                          >
                            {builder.avatar_url ? (
                              <Image
                                src={builder.avatar_url}
                                alt={displayName}
                                width={32}
                                height={32}
                                unoptimized
                                className="size-8 shrink-0 rounded-full border border-border object-cover"
                              />
                            ) : (
                              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background font-mono text-[11px] font-medium text-foreground">
                                {initials}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-xs font-medium text-foreground">
                                  {displayName}
                                </p>
                                {builder.role !== "builder" && (
                                  <ShieldCheck className="size-3 shrink-0 text-primary" />
                                )}
                              </div>
                              <p className="truncate font-mono text-[11px] text-muted-foreground">
                                @{builder.username} ·{" "}
                                {getUniversityShort(builder.university)}
                              </p>
                            </div>

                            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Hint Strip */}
            <div className="flex items-center justify-between border-t border-border bg-background/70 px-4 py-2.5 text-[11px] text-muted-foreground">
              <div className="hidden items-center gap-3 font-mono text-[10px] sm:flex">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>ESC Close</span>
              </div>
              {trimmedQuery.length > 0 ? (
                <Link
                  href={`/archive?q=${encodeURIComponent(trimmedQuery)}`}
                  onClick={closeModal}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-foreground transition-opacity hover:opacity-85"
                >
                  <span>See all archive results</span>
                  <ArrowRight className="size-3" />
                </Link>
              ) : (
                <span className="ml-auto font-mono text-[10px]">
                  Projects &amp; Builders
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}