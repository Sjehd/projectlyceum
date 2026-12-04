import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
    ArrowLeft,
    ArrowUpRight,
    Building2,
    Calendar,
    ChevronUp,
    FolderGit2,
    Globe,
    Layers,
    ShieldCheck,
    Star,
    Users,
} from "lucide-react";
import {
    SITE_CONFIG,
    UNIVERSITIES,
    getUniversityShort,
} from "@/config/constants";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import {
    getCurrentSession,
    PROJECT_CARD_SELECT,
} from "@/lib/supabase/queries";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { ShareProfileButton } from "@/components/profile/share-profile-button";
import { ProfileProjectsTabs } from "@/components/profile/profile-projects-tabs";
import { GithubIcon, LinkedinIcon } from "@/components/icons/social-icons";
import { formatMonthYear } from "@/lib/utils/format-date";
import type { Profile, ProjectCardItem } from "@/types/database";

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{1,38}[a-z0-9]$/;

function parseHandleParam(rawHandle: string): string | null {
    let decoded = rawHandle;
    try {
        decoded = decodeURIComponent(rawHandle);
    } catch {
        return null;
    }

    if (!decoded.startsWith("@")) {
        return null;
    }

    const username = decoded.slice(1).toLowerCase().trim();
    if (!USERNAME_REGEX.test(username)) {
        return null;
    }

    return username;
}

function getUniversityLabel(id: string): string {
    const match = UNIVERSITIES.find((u) => u.id === id);
    return match ? match.label : id;
}

function getRoleBadgeLabel(role: Profile["role"]): string {
    if (role === "admin") return "BDFL · Maintainer";
    if (role === "moderator") return "Moderator";
    return "Builder";
}

async function fetchProfileByUsername(
    username: string
): Promise<Profile | null> {
    const { url, key } = getSupabaseServerEnv();
    if (!url || !key) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle();

    if (error || !data) return null;
    return data as Profile;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ handle: string }>;
}): Promise<Metadata> {
    const { handle } = await params;
    const username = parseHandleParam(handle);

    if (!username) {
        return {
            title: "Builder Not Found",
            robots: { index: false, follow: false },
        };
    }

    const profile = await fetchProfileByUsername(username);
    if (!profile) {
        return {
            title: "Builder Not Found",
            robots: { index: false, follow: false },
        };
    }

    const displayName = profile.full_name || `@${profile.username}`;
    const uniShort = getUniversityShort(profile.university);
    const pageTitle = `${displayName} (@${profile.username})`;
    const description =
        profile.bio ||
        `${displayName} (${uniShort}) — Open-source student builder on Project Lyceum.`;
    const canonicalUrl = `${SITE_CONFIG.url}/@${profile.username}`;

    return {
        title: pageTitle,
        description,
        openGraph: {
            title: `${pageTitle} | ${SITE_CONFIG.name}`,
            description,
            url: canonicalUrl,
            siteName: SITE_CONFIG.name,
            type: "profile",
        },
        twitter: {
            card: "summary_large_image",
            title: `${pageTitle} | ${SITE_CONFIG.name}`,
            description,
        },
    };
}

export default async function BuilderProfilePage({
    params,
}: {
    params: Promise<{ handle: string }>;
}) {
    const { handle } = await params;
    const username = parseHandleParam(handle);

    if (!username) {
        notFound();
    }

    const [profile, session] = await Promise.all([
        fetchProfileByUsername(username),
        getCurrentSession(),
    ]);

    if (!profile) {
        notFound();
    }

    const isOwner = session?.userId === profile.id;
    const isStaff = Boolean(session?.isStaff);
    const canViewQueue = isOwner || isStaff;
    const canViewUpvoted = isOwner || isStaff;

    const supabase = await createClient();

    const [approvedRes, queueRes, upvotedRes] = await Promise.all([
        supabase
            .from("projects")
            .select(PROJECT_CARD_SELECT, { count: "exact" })
            .eq("owner_id", profile.id)
            .eq("is_approved", true)
            .order("created_at", { ascending: false })
            .limit(36),
        supabase
            .from("projects")
            .select(PROJECT_CARD_SELECT, { count: "exact" })
            .eq("owner_id", profile.id)
            .eq("is_approved", false)
            .order("created_at", { ascending: false })
            .limit(36),
        canViewUpvoted
            ? supabase
                  .from("project_upvotes")
                  .select(
                      `created_at, projects:project_id (${PROJECT_CARD_SELECT})`,
                      { count: "exact" }
                  )
                  .eq("user_id", profile.id)
                  .eq("projects.is_approved", true)
                  .order("created_at", { ascending: false })
                  .limit(36)
            : Promise.resolve({ data: null, count: 0 }),
    ]);

    const approvedProjects =
        (approvedRes.data as unknown as ProjectCardItem[] | null) ?? [];
    const queueProjects = canViewQueue
        ? ((queueRes.data as unknown as ProjectCardItem[] | null) ?? [])
        : [];

    const rawUpvotes =
        (upvotedRes.data as unknown as Array<{
            created_at: string;
            projects: ProjectCardItem | null;
        }> | null) ?? [];

    const upvotedProjects = rawUpvotes
        .map((row) => row.projects)
        .filter((p): p is ProjectCardItem => Boolean(p && p.is_approved));

    const approvedCount = approvedRes.count ?? approvedProjects.length;
    const queueCount = queueRes.count ?? queueProjects.length;
    const upvotedCount = upvotedRes.count ?? upvotedProjects.length;

    // Aggregate Builder Metrics across Approved Builds
    const totalUpvotes = approvedProjects.reduce(
        (sum, p) => sum + p.upvote_count,
        0
    );
    const totalStars = approvedProjects.reduce(
        (sum, p) => sum + p.github_stars,
        0
    );
    const openCollaborations = approvedProjects.filter(
        (p) => p.looking_for_contributors
    ).length;

    // Aggregate Top Tech Stack across Approved Builds (sorted by frequency)
    const techCounts = new Map<string, { label: string; count: number }>();
    for (const project of approvedProjects) {
        for (const rawTech of project.tech_stack) {
            const key = rawTech.toLowerCase();
            const existing = techCounts.get(key);
            if (existing) {
                existing.count += 1;
            } else {
                techCounts.set(key, { label: rawTech, count: 1 });
            }
        }
    }
    const topTechStack = Array.from(techCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 14);

    const displayName = profile.full_name || profile.username;
    const initials = displayName.slice(0, 2).toUpperCase();
    const profileUrl = `${SITE_CONFIG.url}/@${profile.username}`;

    return (
        <div className="lyceum-marble-sheen">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
                {/* Top Breadcrumb Bar */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Link
                            href="/archive"
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Archive</span>
                        </Link>
                        <span className="text-border">/</span>
                        <span className="font-mono text-foreground">
                            @{profile.username}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <ShareProfileButton profileUrl={profileUrl} />
                        {isOwner && <EditProfileModal profile={profile} />}
                    </div>
                </div>

                {/* 12-Column Architectural Profile Layout */}
                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                    {/* LEFT 4 COLUMNS: Sticky Builder Dossier Sidebar */}
                    <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
                        {/* Identity Card */}
                        <section className="rounded-md border border-border bg-card p-6 space-y-5">
                            <div className="flex items-start gap-4">
                                {profile.avatar_url ? (
                                    <Image
                                        src={profile.avatar_url}
                                        alt={displayName}
                                        width={72}
                                        height={72}
                                        priority
                                        unoptimized
                                        className="size-[72px] shrink-0 rounded-md border border-border object-cover"
                                    />
                                ) : (
                                    <div className="flex size-[72px] shrink-0 items-center justify-center rounded-md border border-border bg-background font-serif text-xl font-medium text-foreground">
                                        {initials}
                                    </div>
                                )}

                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase text-foreground">
                                        {profile.role !== "builder" && (
                                            <ShieldCheck className="size-3 text-primary" />
                                        )}
                                        <span>{getRoleBadgeLabel(profile.role)}</span>
                                    </span>

                                    <h1 className="truncate font-serif text-2xl font-medium tracking-[0.03em] text-foreground">
                                        {displayName}
                                    </h1>

                                    <p className="truncate font-mono text-xs text-muted-foreground">
                                        @{profile.username}
                                    </p>
                                </div>
                            </div>

                            {/* Bio */}
                            {profile.bio ? (
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {profile.bio}
                                </p>
                            ) : (
                                isOwner && (
                                    <p className="rounded-sm border border-dashed border-border bg-background/60 px-3 py-2.5 text-xs text-muted-foreground">
                                        Add a short bio and social links using{" "}
                                        <span className="text-foreground">Edit Profile</span> so
                                        fellow builders know what you are working on.
                                    </p>
                                )
                            )}

                            {/* Structured Metadata */}
                            <dl className="divide-y divide-border border-t border-border pt-4 text-xs">
                                <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Building2 className="size-3.5 shrink-0" />
                                        <span>Institution</span>
                                    </dt>
                                    <dd className="text-right font-medium text-foreground">
                                        <Link
                                            href={`/archive?uni=${encodeURIComponent(
                                                profile.university
                                            )}`}
                                            className="transition-colors hover:text-primary"
                                        >
                                            {getUniversityLabel(profile.university)}
                                        </Link>
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Calendar className="size-3.5 shrink-0" />
                                        <span>Joined</span>
                                    </dt>
                                    <dd className="font-mono text-foreground">
                                        {formatMonthYear(profile.created_at)}
                                    </dd>
                                </div>
                            </dl>

                            {/* External Social Links */}
                            {(profile.github_url ||
                                profile.linkedin_url ||
                                profile.website_url) && (
                                    <div className="space-y-2 border-t border-border pt-4">
                                        <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                                            Connect
                                        </p>

                                        <div className="space-y-2">
                                            {profile.github_url && (
                                                <a
                                                    href={profile.github_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="flex h-9 items-center justify-between rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <GithubIcon className="size-3.5 text-foreground" />
                                                        <span>GitHub</span>
                                                    </span>
                                                    <ArrowUpRight className="size-3.5 opacity-70" />
                                                </a>
                                            )}

                                            {profile.linkedin_url && (
                                                <a
                                                    href={profile.linkedin_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="flex h-9 items-center justify-between rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <LinkedinIcon className="size-3.5 text-foreground" />
                                                        <span>LinkedIn</span>
                                                    </span>
                                                    <ArrowUpRight className="size-3.5 opacity-70" />
                                                </a>
                                            )}

                                            {profile.website_url && (
                                                <a
                                                    href={profile.website_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="flex h-9 items-center justify-between rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <Globe className="size-3.5 text-foreground" />
                                                        <span>Website</span>
                                                    </span>
                                                    <ArrowUpRight className="size-3.5 opacity-70" />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                )}
                        </section>

                        {/* Aggregated Builder Metrics Grid */}
                        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border">
                            <div className="bg-card p-4">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span className="text-[11px]">Verified Builds</span>
                                    <FolderGit2 className="size-3.5" />
                                </div>
                                <p className="mt-1.5 font-mono text-xl font-medium text-foreground">
                                    {approvedCount}
                                </p>
                            </div>

                            <div className="bg-card p-4">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span className="text-[11px]">Upvotes Earned</span>
                                    <ChevronUp className="size-3.5" />
                                </div>
                                <p className="mt-1.5 font-mono text-xl font-medium text-foreground">
                                    {totalUpvotes.toLocaleString()}
                                </p>
                            </div>

                            <div className="bg-card p-4">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span className="text-[11px]">GitHub Stars</span>
                                    <Star className="size-3.5" />
                                </div>
                                <p className="mt-1.5 font-mono text-xl font-medium text-foreground">
                                    {totalStars.toLocaleString()}
                                </p>
                            </div>

                            <div className="bg-card p-4">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span className="text-[11px]">Open Collabs</span>
                                    <Users className="size-3.5" />
                                </div>
                                <p className="mt-1.5 font-mono text-xl font-medium text-foreground">
                                    {openCollaborations}
                                </p>
                            </div>
                            <p className="col-span-2 bg-card px-4 py-2 font-mono text-[10px] leading-relaxed text-muted-foreground">
                                Upvotes, stars, collaborations, and stack reflect
                                the latest 36 verified builds.
                            </p>
                        </section>

                        {/* Auto-Aggregated Stack & Craft */}
                        {topTechStack.length > 0 && (
                            <section className="space-y-3.5 rounded-md border border-border bg-card p-5">
                                <div className="flex items-center justify-between">
                                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                                        <Layers className="size-3.5" />
                                        <span>Primary Stack</span>
                                    </p>
                                    <span className="font-mono text-[11px] text-muted-foreground">
                                        {topTechStack.length}
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                    {topTechStack.map((item) => (
                                        <Link
                                            key={item.label}
                                            href={`/archive?q=${encodeURIComponent(item.label)}`}
                                            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground transition-colors hover:border-foreground/35"
                                        >
                                            <span>{item.label}</span>
                                            {item.count > 1 && (
                                                <span className="text-[10px] text-muted-foreground">
                                                    ×{item.count}
                                                </span>
                                            )}
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                    </aside>

                    {/* RIGHT 8 COLUMNS: Tabbed Projects, Collaborations, Upvotes & Private Queue */}
                    <section
                        className="lg:col-span-8"
                        aria-label="Builder Projects"
                    >
                        <ProfileProjectsTabs
                            username={profile.username}
                            isOwner={isOwner}
                            canViewUpvoted={canViewUpvoted}
                            canViewQueue={canViewQueue}
                            approvedCount={approvedCount}
                            queueCount={canViewQueue ? queueCount : 0}
                            upvotedCount={upvotedCount}
                            approvedProjects={approvedProjects}
                            queueProjects={queueProjects}
                            upvotedProjects={upvotedProjects}
                        />
                    </section>
                </div>
            </div>
        </div>
    );
}