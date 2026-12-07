import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Compass,
  GitBranch,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ProjectCard } from "@/components/archive/project-card";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { DiscordIcon } from "@/components/icons/social-icons";
import { SITE_CONFIG } from "@/config/constants";
import { getDiscordLiveStats } from "@/lib/discord/community";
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
        .eq("is_featured", false)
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
      error: error ? new Error(error.message) : null,
    };
  } catch (error) {
    return {
      featured: [],
      latest: [],
      totalApproved: 0,
      contributorsCount: 0,
      error:
        error instanceof Error
          ? error
          : new Error("Failed to load homepage data."),
    };
  }
}

export default async function HomePage() {
  await connection();
  const [data, discord] = await Promise.all([
    getHomeData(),
    getDiscordLiveStats(),
  ]);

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
      {/* Architectural Hero Section */}
      <section className="lyceum-marble-sheen relative border-b border-border">
        <div
          aria-hidden="true"
          className="lyceum-fluted-bg pointer-events-none absolute inset-0"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Editorial Copy & Primary Actions */}
            <div className="space-y-6 lg:col-span-7 xl:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-md border border-border bg-card/90 px-3 py-1 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                <span>Open-Source Archive · Sri Lanka</span>
              </div>

              <h1 className="font-serif text-3xl font-medium leading-[1.12] tracking-[0.04em] text-foreground sm:text-5xl lg:text-[54px] xl:text-6xl">
                {SITE_CONFIG.tagline}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
                A permanent, curated sanctuary for Sri Lankan university student
                builders and independent makers to ship open-source work,
                document raw ideas, and recruit collaborators-beyond fleeting
                social feeds.
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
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
              </div>
            </div>

            {/* Right Column: Architectural Brand Emblem (Desktop Only) */}
            <div
              aria-hidden="true"
              className="hidden items-center justify-center lg:col-span-5 lg:flex xl:col-span-4"
            >
              <div className="relative flex size-72 items-center justify-center xl:size-80">
                <div className="absolute inset-0 rounded-full border border-border/80" />
                <div className="absolute inset-5 rounded-full border border-dashed border-border/60" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-linear-to-r from-transparent via-border/70 to-transparent" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-linear-to-b from-transparent via-border/70 to-transparent" />
                <div className="absolute inset-8 rounded-full bg-[radial-gradient(circle,rgba(250,250,250,0.06)_0%,transparent_72%)]" />

                <span className="absolute left-3 top-3 size-2.5 border-l border-t border-foreground/25" />
                <span className="absolute right-3 top-3 size-2.5 border-r border-t border-foreground/25" />
                <span className="absolute bottom-3 left-3 size-2.5 border-b border-l border-foreground/25" />
                <span className="absolute bottom-3 right-3 size-2.5 border-b border-r border-foreground/25" />

                <div className="relative flex size-48 items-center justify-center rounded-md border border-border bg-card/85 shadow-2xl backdrop-blur-sm xl:size-52">
                  <LyceumLogo size={148} className="opacity-95" />
                </div>

                <span className="absolute -bottom-3 rounded-sm border border-border bg-background px-2.5 py-0.5 font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">
                  LYCEUM · LK
                </span>
              </div>
            </div>
          </div>

          {/* Metrics Strip */}
          <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:mt-14 sm:grid-cols-4">
            <div className="bg-card px-4 py-4 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                {data.totalApproved}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Verified Builds
              </p>
            </div>
            <div className="bg-card px-4 py-4 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                {data.contributorsCount}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Open Collaborations
              </p>
            </div>
            <div className="bg-card px-4 py-4 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                0
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Project Sponsors
              </p>
            </div>
            <div className="bg-card px-4 py-4 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                AGPL-3.0
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Open-Source Core
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Pillars / Feature Section */}
      <section
        aria-labelledby="lyceum-pillars-heading"
        className="border-b border-border bg-background"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                The Architecture
              </p>
              <h2
                id="lyceum-pillars-heading"
                className="mt-1 font-serif text-2xl font-medium tracking-[0.04em] text-foreground"
              >
                Built Beyond Ephemeral Feeds
              </h2>
            </div>

            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-right">
              Everything student makers and independent builders need to archive
              work, stay discoverable, and ship together.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                index: "01",
                icon: Archive,
                title: "Permanent Showcase",
                description:
                  "Great coursework and side projects shouldn't vanish in social feeds. Every build gets a permanent, indexed link filterable by campus and stack.",
                meta: "PERMANENT /p/ SLUG",
              },
              {
                index: "02",
                icon: GitBranch,
                title: "1-Click GitHub Sync",
                description:
                  "Import any public repository in seconds-tech stack, stars, license, and README sync automatically with crisp client-side WebP thumbnails.",
                meta: "GITHUB API · WEBP",
              },
              {
                index: "03",
                icon: Users,
                title: "Recruit Teammates",
                description:
                  "Mark active builds as Seeking Contributors, specify exact roles needed, and connect with builders across Sri Lankan campuses.",
                meta: "ROLE MATCHING",
              },
              {
                index: "04",
                icon: ShieldCheck,
                title: "Curated & Open Source",
                description:
                  "Human moderation keeps the archive spam-free, while Project Lyceum itself is built openly so students can contribute features.",
                meta: "AGPL-3.0 · CURATED",
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.index}
                  className="group flex flex-col justify-between bg-card p-6 transition-colors hover:bg-secondary/40"
                >
                  <div>
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex size-9 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors group-hover:border-foreground/30">
                        <Icon className="size-4" />
                      </div>
                      <span className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground/70">
                        {pillar.index}
                      </span>
                    </div>

                    <h3 className="text-sm font-medium tracking-tight text-foreground">
                      {pillar.title}
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>

                  <p className="mt-6 border-t border-border/70 pt-3 font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground/80">
                    {pillar.meta}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curated Showcase & Unified Community Section */}
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {data.totalApproved === 0 ? (
          <section className="rounded-md border border-border bg-card px-6 py-14 text-center">
            <h2 className="font-serif text-xl font-medium text-foreground">
              The archive is ready for its first build
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
              Start before you’re ready. Share your open-source work with Sri
              Lankan builders and invite collaborators.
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
          </>
        )}

        {/* Unified Collaboration & Discord Courtyard Section */}
        <section
          aria-labelledby="lyceum-courtyard-heading"
          className="overflow-hidden rounded-md border border-border bg-card"
        >
          {/* Unified Header Strip */}
          <div className="flex flex-col gap-4 border-b border-border bg-background/50 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="flex items-center gap-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-card">
                <Users className="size-4 text-foreground" />
              </div>
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                  Build Together · The Courtyard
                </p>
                <h2
                  id="lyceum-courtyard-heading"
                  className="mt-0.5 font-serif text-xl font-medium tracking-[0.04em] text-foreground"
                >
                  Collaborate Across Campuses
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/archive?contributors=1"
                className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <span className="size-1.5 rounded-full bg-primary" />
                <span className="text-foreground">
                  {data.contributorsCount}
                </span>
                <span>
                  open{" "}
                  {data.contributorsCount === 1
                    ? "collaboration"
                    : "collaborations"}
                </span>
              </Link>

              <Link
                href="/discord"
                className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <DiscordIcon className="size-3.5 text-foreground" />
                {discord.onlineCount !== null ? (
                  <>
                    <span className="text-foreground">
                      {discord.onlineCount}
                    </span>
                    <span>online on Discord</span>
                  </>
                ) : (
                  <span>Discord Live</span>
                )}
              </Link>
            </div>
          </div>

          {/* Symmetrical 3-Column Hairline Grid */}
          <div className="grid grid-cols-1 gap-px bg-border lg:grid-cols-3">
            {/* 01: Contribute */}
            <div className="flex flex-col justify-between gap-6 bg-card p-6 transition-colors hover:bg-secondary/30 sm:p-8">
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                  01 · Contribute
                </p>
                <h3 className="text-base font-medium tracking-tight text-foreground">
                  Join an active build
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Lend your engineering, design, or research skills to Sri
                  Lankan student projects actively looking for contributors.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/archive?contributors=1"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                >
                  <span>Explore collaborations</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>

            {/* 02: Recruit */}
            <div className="flex flex-col justify-between gap-6 bg-card p-6 transition-colors hover:bg-secondary/30 sm:p-8">
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                  02 · Recruit
                </p>
                <h3 className="text-base font-medium tracking-tight text-foreground">
                  Bring teammates to your project
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Ship your own build, tag the exact roles you need, and invite
                  makers from campuses across Sri Lanka onto your team.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/submit"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                >
                  <Plus className="size-3.5" />
                  <span>Submit &amp; recruit</span>
                </Link>
              </div>
            </div>

            {/* 03: Discord Workshop */}
            <div className="flex flex-col justify-between gap-6 bg-card p-6 transition-colors hover:bg-secondary/30 sm:p-8">
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                  03 · Live Workshop
                </p>
                <h3 className="text-base font-medium tracking-tight text-foreground">
                  Build alongside makers on Discord
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Share WIP screenshots in{" "}
                  <span className="font-mono text-xs text-foreground">
                    #ship-log
                  </span>
                  , debug architecture, and get real-time alerts when builds
                  publish.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={SITE_CONFIG.discordInvite}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <DiscordIcon className="size-3.5" />
                  <span>Join Discord</span>
                  <ArrowUpRight className="size-3.5" />
                </a>

                <Link
                  href="/discord"
                  className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  Explore Channels
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}