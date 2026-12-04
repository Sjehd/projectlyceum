import Link from "next/link";
import { ArrowUpRight, Compass, Plus } from "lucide-react";
import { ArchiveExplorer } from "@/components/projects/archive-explorer";
import { SITE_CONFIG, UNIVERSITIES } from "@/config/constants";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import type { ProjectWithAuthor } from "@/types/database";

async function getApprovedProjects(): Promise<ProjectWithAuthor[]> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select(
        `
        *,
        profiles (
          username,
          full_name,
          avatar_url,
          university
        )
      `
      )
      .eq("is_approved", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60);

    if (error || !data) return [];
    return data as ProjectWithAuthor[];
  } catch {
    return [];
  }
}

interface HomePageProps {
  searchParams: Promise<{ contributors?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [projects, params] = await Promise.all([
    getApprovedProjects(),
    searchParams,
  ]);

  const initialContributorsOnly =
    params.contributors === "1" || params.contributors === "true";

  const contributorCount = projects.filter(
    (p) => p.looking_for_contributors
  ).length;

  return (
    <div className="relative overflow-hidden">
      {/* Subtle Architectural Marble Light & Grid */}
      <div className="lyceum-marble-sheen border-b border-border">
        <div className="lyceum-grid-bg">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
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
                <a
                  href="#archive"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Compass className="size-4" />
                  <span>Explore Archive</span>
                </a>

                <Link
                  href="/login?next=/submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                >
                  <Plus className="size-4" />
                  <span>Submit a Build</span>
                </Link>

                <a
                  href={SITE_CONFIG.githubRepo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1.5 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="size-4" />
                </a>
              </div>
            </div>

            {/* Minimal Architectural Metrics Strip */}
            <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  {projects.length}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Verified Builds
                </p>
              </div>
              <div className="bg-card px-5 py-4">
                <p className="font-mono text-lg font-medium text-foreground">
                  {contributorCount}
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
                  MIT
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Open-Source Core
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Archive Explorer */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ArchiveExplorer
          initialProjects={projects}
          initialContributorsOnly={initialContributorsOnly}
        />
      </div>
    </div>
  );
}