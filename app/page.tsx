import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  Plus,
  Users,
} from "lucide-react";
import { ProjectCard } from "@/components/archive/project-card";
import { SITE_CONFIG, UNIVERSITIES } from "@/config/constants";
import {
  fetchArchiveFacets,
  PROJECT_CARD_SELECT,
} from "@/lib/supabase/queries";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import type { ProjectCardItem } from "@/types/database";

async function getHomeData(): Promise<{
  featured: ProjectCardItem[];
  latest: ProjectCardItem[];
  totalApproved: number;
  contributorsCount: number;
  error: Error | null;
}> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) {
    return {
      featured: [],
      latest: [],
      totalApproved: 0,
      contributorsCount: 0,
      error: new Error("Supabase environment variables are not configured."),
    };
  }

  try {
    const supabase = await createClient();
    const [featuredResult, latestResult, facetResult] = await Promise.all([
      supabase
        .from("projects")
        .select(PROJECT_CARD_SELECT)
        .eq("is_approved", true)
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("projects")
        .select(PROJECT_CARD_SELECT)
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(8),
      fetchArchiveFacets(),
    ]);

    const error =
      featuredResult.error || latestResult.error || facetResult.error || null;

    return {
      featured:
        (featuredResult.data as unknown as ProjectCardItem[] | null) ?? [],
      latest: (latestResult.data as unknown as ProjectCardItem[] | null) ?? [],
      totalApproved: facetResult.facets.totalApproved,
      contributorsCount: facetResult.facets.contributorsCount,
      error: error
        ? new Error(error.message)
        : null,
    };
  } catch (error) {
    return {
      featured: [],
      latest: [],
      totalApproved: 0,
      contributorsCount: 0,
      error:
        error instanceof Error ? error : new Error("Failed to load homepage data."),
    };
  }
}

export default async function HomePage() {
  await connection();
  const data = await getHomeData();

  if (data.error) {
    console.error("[home] failed to load homepage data", data.error);
    return (
      <div className="lyceum-marble-sheen">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="rounded-md border border-border bg-card p-6 sm:p-8">
            <AlertTriangle className="size-5 text-muted-foreground" />
            <h1 className="mt-4 font-serif text-xl text-foreground">
              Project Lyceum is temporarily unavailable
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We could not load the project archive. Please try again shortly.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Retry
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <div className="lyceum-marble-sheen border-b border-border">
        <div className="lyceum-grid-bg">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-md border border-border bg-card/90 px-3 py-1 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                <span>Open-Source Archive · Sri Lanka</span>
              </div>

              <h1 className="font-serif text-4xl font-medium leading-[1.12] tracking-[0.04em] text-foreground sm:text-5xl md:text-6xl">
                {SITE_CONFIG.tagline}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                A permanent, curated sanctuary for Sri Lankan university student
                builders and independent makers to ship open-source work,
                document raw ideas, and recruit collaborators—beyond fleeting
                social feeds.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/archive"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Compass className="size-4" />
                  <span>Explore Archive</span>
                </Link>

                <Link
                  href="/submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                >
                  <Plus className="size-4" />
                  <span>Submit a Build</span>
                </Link>

                <a
                  href={SITE_CONFIG.githubRepo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="size-4" />
                </a>
              </div>
            </div>

            <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  {data.totalApproved}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Verified Builds
                </p>
              </div>
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  {data.contributorsCount}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Open Collaborations
                </p>
              </div>
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  {UNIVERSITIES.length}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Campuses &amp; Tracks
                </p>
              </div>
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  AGPL-3.0
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Open-Source Core
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {data.totalApproved === 0 ? (
          <section className="rounded-md border border-border bg-card px-6 py-14 text-center">
            <h2 className="font-serif text-xl font-medium text-foreground">
              The archive is ready for its first build
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
              Start before you’re ready. Share your open-source work with
              Sri Lankan builders and invite collaborators.
            </p>
            <Link
              href="/submit"
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus className="size-3.5" />
              Submit the first build
            </Link>
          </section>
        ) : (
          <>
            {data.featured.length > 0 && (
              <section>
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                      Curated by the Lyceum
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-medium tracking-[0.04em] text-foreground">
                      Featured Builds
                    </h2>
                  </div>
                  <Link
                    href="/archive?featured=1"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>View Featured</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {data.featured.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </section>
            )}

            {data.latest.length > 0 && (
              <section>
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                      Recently verified
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-medium tracking-[0.04em] text-foreground">
                      Latest Verified Builds
                    </h2>
                  </div>
                  <Link
                    href="/archive"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>Browse Full Archive</span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {data.latest.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </section>
            )}

            <section className="flex flex-col gap-5 rounded-md border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                  <Users className="size-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                    Build together
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-medium text-foreground">
                    {data.contributorsCount} open collaborations
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Find a Sri Lankan project looking for your skills.
                  </p>
                </div>
              </div>
              <Link
                href="/archive?contributors=1"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Explore collaborations
                <ArrowUpRight className="size-3.5" />
              </Link>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
