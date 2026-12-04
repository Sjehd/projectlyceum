"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronUp,
  FolderGit2,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import {
  PROJECT_CATEGORIES,
  UNIVERSITIES,
  getUniversityShort,
} from "@/config/constants";
import type { ProjectWithAuthor } from "@/types/database";
import { cn } from "@/lib/utils";

interface ArchiveExplorerProps {
  initialProjects: ProjectWithAuthor[];
  initialContributorsOnly?: boolean;
}

export function ArchiveExplorer({
  initialProjects,
  initialContributorsOnly = false,
}: ArchiveExplorerProps) {
  const [query, setQuery] = useState("");
  const [selectedUniversity, setSelectedUniversity] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [contributorsOnly, setContributorsOnly] = useState(
    initialContributorsOnly
  );

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();

    return initialProjects.filter((project) => {
      if (
        selectedUniversity !== "all" &&
        project.university !== selectedUniversity
      ) {
        return false;
      }

      if (selectedCategory !== "all" && project.category !== selectedCategory) {
        return false;
      }

      if (contributorsOnly && !project.looking_for_contributors) {
        return false;
      }

      if (q) {
        const haystack = [
          project.title,
          project.tagline,
          project.category,
          getUniversityShort(project.university),
          ...project.tech_stack,
          ...project.needed_roles,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    initialProjects,
    query,
    selectedUniversity,
    selectedCategory,
    contributorsOnly,
  ]);

  const hasActiveFilters =
    query.trim() !== "" ||
    selectedUniversity !== "all" ||
    selectedCategory !== "all" ||
    contributorsOnly;

  function clearFilters() {
    setQuery("");
    setSelectedUniversity("all");
    setSelectedCategory("all");
    setContributorsOnly(false);
  }

  return (
    <section id="archive" className="py-14 sm:py-16">
      {/* Header Row */}
      <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            Curated Index
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-[0.06em] uppercase text-foreground">
            The Archive
          </h2>
        </div>

        <p className="font-mono text-xs text-muted-foreground">
          Showing{" "}
          <span className="text-foreground">{filteredProjects.length}</span> of{" "}
          <span className="text-foreground">{initialProjects.length}</span>{" "}
          verified builds
        </p>
      </div>

      {/* Architectural Command / Filter Bar */}
      <div className="mb-6 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, tech stack, or roles..."
              className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-foreground/40 focus:outline-none"
            />
          </div>

          {/* University Select */}
          <div className="relative md:col-span-4">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <select
              value={selectedUniversity}
              onChange={(e) => setSelectedUniversity(e.target.value)}
              aria-label="Filter by university"
              className="h-10 w-full appearance-none rounded-md border border-border bg-card pl-9 pr-8 text-sm text-foreground transition-colors focus:border-foreground/40 focus:outline-none"
            >
              <option value="all">All Universities &amp; Independent</option>
              {UNIVERSITIES.map((uni) => (
                <option key={uni.id} value={uni.id}>
                  {uni.label}
                </option>
              ))}
            </select>
          </div>

          {/* Looking for Contributors Toggle */}
          <button
            type="button"
            onClick={() => setContributorsOnly((prev) => !prev)}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3.5 text-xs font-medium transition-colors md:col-span-3",
              contributorsOnly
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            )}
          >
            <Users className="size-3.5" />
            <span>Looking for Contributors</span>
          </button>
        </div>

        {/* Category Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs transition-colors",
              selectedCategory === "all"
                ? "border-foreground/40 bg-secondary text-foreground"
                : "border-border bg-transparent text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            )}
          >
            All Disciplines
          </button>

          {PROJECT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs transition-colors",
                selectedCategory === category
                  ? "border-foreground/40 bg-secondary text-foreground"
                  : "border-border bg-transparent text-muted-foreground hover:border-foreground/25 hover:text-foreground"
              )}
            >
              {category}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid or Clean Architectural Empty State */}
      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-border bg-card px-6 py-20 text-center">
          <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
            <FolderGit2 className="size-5 text-muted-foreground" />
          </div>
          <h3 className="font-serif text-lg tracking-[0.06em] uppercase text-foreground">
            {initialProjects.length === 0
              ? "The Archive Awaits Its First Artifact"
              : "No Matching Builds Found"}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {initialProjects.length === 0
              ? "Database connected and ready. Ship the first verified open-source project from your campus or independent desk."
              : "Try broadening your university, discipline, or search terms to explore other student projects."}
          </p>
          <div className="mt-6 flex items-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Clear All Filters
              </button>
            ) : (
              <Link
                href="/login?next=/submit"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Submit the First Project
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-md border border-border bg-card transition-colors duration-200 hover:border-foreground/25"
            >
              {/* Thumbnail */}
              <Link
                href={`/p/${project.slug}`}
                className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-background"
              >
                <Image
                  src={project.thumbnail_url}
                  alt={project.title}
                  fill
                  unoptimized
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                {project.looking_for_contributors && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm border border-foreground/20 bg-background/90 px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase text-foreground backdrop-blur-sm">
                    <span className="size-1.5 rounded-full bg-primary" />
                    Seeking Contributors
                  </span>
                )}
              </Link>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
                    {getUniversityShort(project.university)} · {project.category}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    <ChevronUp className="size-3" />
                    {project.upvote_count}
                  </span>
                </div>

                <Link
                  href={`/p/${project.slug}`}
                  className="text-base font-medium tracking-tight text-foreground transition-colors group-hover:text-primary"
                >
                  {project.title}
                </Link>

                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {project.tagline}
                </p>

                {/* Tech Stack Pills */}
                {project.tech_stack.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.tech_stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {/* Card Footer */}
                <div className="mt-auto flex items-center justify-between border-t border-border pt-4 mt-5 text-xs text-muted-foreground">
                  <span className="truncate font-mono text-[11px]">
                    @{project.profiles?.username || "builder"}
                  </span>

                  <a
                    href={project.repo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
                  >
                    <span>Source</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}