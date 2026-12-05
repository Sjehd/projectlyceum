import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, FolderGit2, Plus } from "lucide-react";
import { SITE_CONFIG } from "@/config/constants";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import { buildArchiveHref } from "@/lib/utils/archive-params";
import {
  fetchArchiveFacets,
  PROJECT_CARD_SELECT,
} from "@/lib/supabase/queries";
import {
  ARCHIVE_PAGE_SIZE,
  countActiveFilters,
  parseArchiveSearchParams,
  type ArchiveFacets,
  type ArchiveFilters,
} from "@/lib/utils/archive-params";
import { ArchiveShell } from "@/components/archive/archive-shell";
import { ProjectCard } from "@/components/archive/project-card";
import { ArchivePagination } from "@/components/archive/archive-pagination";
import type { ProjectCardItem } from "@/types/database";

export const metadata: Metadata = {
  title: "The Archive",
  description:
    "Browse verified open-source projects built by Sri Lankan university students and independent builders. Filter by campus, discipline, and open contributor roles.",
  openGraph: {
    title: `The Archive | ${SITE_CONFIG.name}`,
    description:
      "Explore verified open-source student builds across Sri Lankan universities and independent tracks.",
    url: `${SITE_CONFIG.url}/archive`,
  },
};

interface ArchiveDataResult {
  projects: ProjectCardItem[];
  totalMatching: number;
  facets: ArchiveFacets;
  error: Error | null;
}

async function fetchArchiveData(
  filters: ArchiveFilters
): Promise<ArchiveDataResult> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) {
    return {
      projects: [],
      totalMatching: 0,
      facets: {
        totalApproved: 0,
        contributorsCount: 0,
        featuredCount: 0,
        byUniversity: {},
        byCategory: {},
      },
      error: new Error("Supabase environment variables are not configured."),
    };
  }

  try {
    const supabase = await createClient();

    // 1. Build Filtered & Paginated Query
    let query = supabase
      .from("projects")
      .select(PROJECT_CARD_SELECT, { count: "exact" })
      .eq("is_approved", true);

    if (filters.uni) {
      query = query.eq("university", filters.uni);
    }

    if (filters.cat) {
      query = query.eq("category", filters.cat);
    }

    if (filters.contributors) {
      query = query.eq("looking_for_contributors", true);
    }

    if (filters.featured) {
      query = query.eq("is_featured", true);
    }

    if (filters.tech) {
      query = query.contains("tech_stack", [filters.tech]);
    }

    if (filters.role) {
      query = query.contains("needed_roles", [filters.role]);
    }

    if (filters.q) {
      const safeQ = filters.q
        .replace(/["\\(),%]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (safeQ) {
        query = query.or(
          `search_vector.wfts(english)."${safeQ}",title.ilike."%${safeQ}%",tagline.ilike."%${safeQ}%"`
        );
      }
    }

    // Apply Sort Order
    switch (filters.sort) {
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      case "upvotes":
        query = query
          .order("upvote_count", { ascending: false })
          .order("created_at", { ascending: false });
        break;
      case "stars":
        query = query
          .order("github_stars", { ascending: false })
          .order("created_at", { ascending: false });
        break;
      case "featured":
      default:
        query = query
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false });
        break;
    }

    const from = (filters.page - 1) * ARCHIVE_PAGE_SIZE;
    const to = from + ARCHIVE_PAGE_SIZE - 1;
    query = query.range(from, to);

    const [projectsRes, facetResult] = await Promise.all([
      query,
      fetchArchiveFacets(),
    ]);

    return {
      projects: (projectsRes.data as unknown as ProjectCardItem[] | null) ?? [],
      totalMatching: projectsRes.count ?? 0,
      facets: facetResult.facets,
      error: projectsRes.error
        ? new Error(projectsRes.error.message)
        : facetResult.error,
    };
  } catch (error) {
    return {
      projects: [],
      totalMatching: 0,
      facets: {
        totalApproved: 0,
        contributorsCount: 0,
        featuredCount: 0,
        byUniversity: {},
        byCategory: {},
      },
      error:
        error instanceof Error ? error : new Error("Failed to load the archive."),
    };
  }
}

interface ArchivePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const rawParams = await searchParams;
  const filters = parseArchiveSearchParams(rawParams);

  const { projects, totalMatching, facets, error } =
    await fetchArchiveData(filters);

  if (error) {
    console.error("[archive] failed to load archive data", error);
    return (
      <div className="lyceum-marble-sheen">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-md border border-border bg-card p-6 sm:p-8">
            <AlertTriangle className="size-5 text-muted-foreground" />
            <h1 className="mt-4 font-serif text-xl text-foreground">
              Archive temporarily unavailable
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We could not load verified builds. Please retry in a moment.
            </p>
            <Link
              href="/archive"
              className="mt-5 inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Retry
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalMatching / ARCHIVE_PAGE_SIZE));
  if (totalMatching > 0 && filters.page > totalPages) {
    redirect(buildArchiveHref(filters, { page: totalPages }));
  }
  const currentPage = Math.min(filters.page, totalPages);
  const showingFrom =
    totalMatching === 0 ? 0 : (currentPage - 1) * ARCHIVE_PAGE_SIZE + 1;
  const showingTo = Math.min(
    totalMatching,
    (currentPage - 1) * ARCHIVE_PAGE_SIZE + projects.length
  );

  const hasActiveFilters = countActiveFilters(filters) > 0;

  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Architectural Page Header */}
        <header className="mb-8 flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              <span>Curated Open-Source Index</span>
            </div>
            <h1 className="font-serif text-3xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-4xl">
              The Archive
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Explore {facets.totalApproved} verified builds shipped by Sri
              Lankan university students and independent makers. Filter by
              campus, discipline, or open collaboration roles.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="size-4" />
              <span>Submit a Build</span>
            </Link>
          </div>
        </header>

        {/* Responsive Sidebar + Toolbar + Grid + Pagination */}
        <ArchiveShell
          filters={{ ...filters, page: currentPage }}
          facets={facets}
          totalMatching={totalMatching}
          showingFrom={showingFrom}
          showingTo={showingTo}
        >
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-border bg-card px-6 py-20 text-center">
              <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
                <FolderGit2 className="size-5 text-muted-foreground" />
              </div>

              <h2 className="font-serif text-lg tracking-[0.06em] uppercase text-foreground">
                {facets.totalApproved === 0
                  ? "The Archive Awaits Its First Build"
                  : "No Matching Builds Found"}
              </h2>

              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {facets.totalApproved === 0
                  ? "Be the first builder to publish an open-source project to Project Lyceum."
                  : "No verified builds matched your active filters. Try clearing a few filters or broadening your search."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters ? (
                  <Link
                    href="/archive"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Reset All Filters
                  </Link>
                ) : (
                  <Link
                    href="/submit"
                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Submit the First Project
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>

              <ArchivePagination
                filters={filters}
                currentPage={currentPage}
                totalPages={totalPages}
              />
            </>
          )}
        </ArchiveShell>
      </div>
    </div>
  );
}