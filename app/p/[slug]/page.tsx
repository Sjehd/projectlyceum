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
    Clock,
    ExternalLink,
    FolderGit2,
    Globe,
    Layers,
    Scale,
    ShieldAlert,
    Sparkles,
    Star,
    Tag,
    Users,
    XCircle,
} from "lucide-react";
import {
    SITE_CONFIG,
    UNIVERSITIES,
    getUniversityShort,
} from "@/config/constants";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import { getCurrentSession } from "@/lib/supabase/queries";
import { MarkdownRenderer } from "@/components/projects/markdown-renderer";
import { UpvoteButton } from "@/components/projects/upvote-button";
import { ShareProjectButton } from "@/components/projects/share-project-button";
import { ContactChannelBox } from "@/components/projects/contact-channel-box";
import { GithubIcon, LinkedinIcon } from "@/components/icons/social-icons";
import { formatDate } from "@/lib/utils/format-date";
import { escapePostgrestQuotedValue } from "@/lib/utils/postgrest";
import type { Profile, Project, ProjectWithAuthor } from "@/types/database";
import { TechBadge } from "@/components/ui/tech-badge";

interface ProjectDetailRecord extends Project {
    profiles: Profile | null;
}

function getUniversityLabel(id: string): string {
    const found = UNIVERSITIES.find((u) => u.id === id);
    return found ? found.label : id;
}

async function fetchProjectBySlug(
    slug: string
): Promise<ProjectDetailRecord | null> {
    const { url, key } = getSupabaseServerEnv();
    if (!url || !key) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("projects")
        .select(
            `
      *,
      profiles:owner_id (
        id,
        username,
        full_name,
        bio,
        avatar_url,
        university,
        github_url,
        linkedin_url,
        website_url,
        role,
        created_at,
        updated_at
      )
    `
        )
        .eq("slug", slug)
        .maybeSingle();

    if (error || !data) return null;
    return data as unknown as ProjectDetailRecord;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const project = await fetchProjectBySlug(slug);

    if (!project || !project.is_approved) {
        return {
            title: "Project Not Found",
            robots: { index: false, follow: false },
        };
    }

    const uniShort = getUniversityShort(project.university);
    const pageTitle = `${project.title} (${uniShort})`;
    const canonicalUrl = `${SITE_CONFIG.url}/p/${project.slug}`;

    return {
        title: pageTitle,
        description: project.tagline,
        openGraph: {
            title: `${pageTitle} | ${SITE_CONFIG.name}`,
            description: project.tagline,
            url: canonicalUrl,
            siteName: SITE_CONFIG.name,
            type: "article",
        },
        twitter: {
            card: "summary_large_image",
            title: `${pageTitle} | ${SITE_CONFIG.name}`,
            description: project.tagline,
        },
    };
}

export default async function ProjectDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    const [project, session] = await Promise.all([
        fetchProjectBySlug(slug),
        getCurrentSession(),
    ]);

    if (!project) {
        notFound();
    }

    const isOwner = session?.userId === project.owner_id;
    const isStaff = Boolean(session?.isStaff);

    if (!project.is_approved && !isOwner && !isStaff) {
        notFound();
    }

    const supabase = await createClient();

    const safeCategory = escapePostgrestQuotedValue(project.category);
    const safeUniversity = escapePostgrestQuotedValue(project.university);

    const [upvoteRes, relatedRes] = await Promise.all([
        session
            ? supabase
                .from("project_upvotes")
                .select("project_id")
                .eq("project_id", project.id)
                .eq("user_id", session.userId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        supabase
            .from("projects")
            .select(
                `
        *,
        profiles:owner_id (
          username,
          full_name,
          avatar_url,
          university
        )
      `
            )
            .eq("is_approved", true)
            .neq("id", project.id)
            .or(`category.eq."${safeCategory}",university.eq."${safeUniversity}"`)
            .order("is_featured", { ascending: false })
            .order("upvote_count", { ascending: false })
            .limit(3),
    ]);

    const initialUpvoted = Boolean(upvoteRes.data);
    const relatedProjects =
        (relatedRes.data as unknown as ProjectWithAuthor[] | null) ?? [];

    const shareUrl = `${SITE_CONFIG.url}/p/${project.slug}`;
    const author = project.profiles;
    const authorDisplayName = author?.full_name || author?.username || "Builder";
    const authorInitials = authorDisplayName.slice(0, 2).toUpperCase();

    return (
        <div className="lyceum-marble-sheen">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
                {/* Top Breadcrumb Bar */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Link
                            href="/archive"
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Archive</span>
                        </Link>
                        <span className="text-border">/</span>
                        <span className="font-mono text-[11px] uppercase">
                            {getUniversityShort(project.university)}
                        </span>
                        <span className="text-border">/</span>
                        <span className="max-w-[220px] truncate text-foreground sm:max-w-md">
                            {project.title}
                        </span>
                    </div>

                    <span className="font-mono text-[11px] text-muted-foreground">
                        /p/{project.slug}
                    </span>
                </div>

                {/* Moderation Status Banner (Visible to Owner or Staff when not approved) */}
                {!project.is_approved && (
                    <div className="mb-8 rounded-md border border-border bg-card p-4 sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-3">
                                {project.moderation_status === "rejected" ? (
                                    <XCircle className="mt-0.5 size-5 shrink-0 text-red-400" />
                                ) : (
                                    <Clock className="mt-0.5 size-5 shrink-0 text-primary" />
                                )}
                                <div className="space-y-1">
                                    <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                                        {project.moderation_status === "rejected"
                                            ? "Moderation Status · Needs Revision"
                                            : "Moderation Status · Pending Approval"}
                                    </p>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {project.moderation_status === "rejected"
                                            ? project.rejection_reason ||
                                            "This submission requires updates before it can be published to the public Archive."
                                            : "Only you and Project Lyceum maintainers can view this preview right now. Once approved, it will appear live in the Archive and unlock upvotes."}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {isOwner && (
                                    <Link
                                        href={`/p/${project.slug}/edit`}
                                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                    >
                                        {project.moderation_status === "rejected"
                                            ? "Edit & Resubmit"
                                            : "Edit Build"}
                                    </Link>
                                )}
                                {isStaff && (
                                    <Link
                                        href="/admin"
                                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                                    >
                                        <ShieldAlert className="size-3.5" />
                                        <span>Open Moderation Queue</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Hero Header Block */}
                <header className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 font-mono text-[11px] tracking-wider uppercase text-foreground">
                                {getUniversityShort(project.university)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
                                {project.category}
                            </span>
                            {project.is_featured && (
                                <span className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/30 bg-secondary px-2.5 py-1 font-mono text-[11px] tracking-wider uppercase text-foreground">
                                    <Sparkles className="size-3 text-primary" />
                                    Featured
                                </span>
                            )}
                            {project.looking_for_contributors && (
                                <span className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/25 bg-card px-2.5 py-1 font-mono text-[11px] tracking-wider uppercase text-foreground">
                                    <span className="size-1.5 rounded-full bg-primary" />
                                    Seeking Contributors
                                </span>
                            )}
                        </div>

                        <h1 className="font-serif text-3xl font-medium leading-tight tracking-[0.04em] text-foreground sm:text-4xl lg:text-5xl">
                            {project.title}
                        </h1>

                        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                            {project.tagline}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {isOwner && (
                            <Link
                                href={`/p/${project.slug}/edit`}
                                className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
                            >
                                {project.moderation_status === "rejected"
                                    ? "Edit & Resubmit"
                                    : "Edit Build"}
                            </Link>
                        )}
                        <UpvoteButton
                            projectId={project.id}
                            slug={project.slug}
                            initialCount={project.upvote_count}
                            initialUpvoted={initialUpvoted}
                            isApproved={project.is_approved}
                            isAuthenticated={Boolean(session)}
                        />
                        <ShareProjectButton
                            title={project.title}
                            tagline={project.tagline}
                            shareUrl={shareUrl}
                        />
                    </div>
                </header>

                {/* 12-Column Split Layout */}
                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                    {/* LEFT 8 COLUMNS */}
                    <div className="space-y-8 lg:col-span-8">
                        <div className="overflow-hidden rounded-md border border-border bg-card">
                            <div className="relative aspect-[16/9] w-full bg-background">
                                <Image
                                    src={project.thumbnail_url}
                                    alt={project.title}
                                    fill
                                    priority
                                    unoptimized
                                    className="object-cover"
                                />
                            </div>
                        </div>

                        {/* Mobile Primary Links */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
                            {project.live_url && (
                                <a
                                    href={project.live_url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                >
                                    <ExternalLink className="size-4" />
                                    <span>Open Live Demo</span>
                                </a>
                            )}
                            {project.repo_url && (
                                <a
                                    href={project.repo_url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
                                >
                                    <GithubIcon className="size-4" />
                                    <span>View Source Code</span>
                                    <ArrowUpRight className="size-3.5 text-muted-foreground" />
                                </a>
                            )}
                        </div>

                        {/* Overview & Documentation */}
                        <section className="rounded-md border border-border bg-card p-6 sm:p-8">
                            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                                <div>
                                    <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                                        Documentation
                                    </p>
                                    <h2 className="mt-1 font-serif text-xl font-medium tracking-[0.05em] uppercase text-foreground">
                                        Overview &amp; Architecture
                                    </h2>
                                </div>
                                <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                                    Updated {formatDate(project.updated_at)}
                                </span>
                            </div>

                            <MarkdownRenderer content={project.description} />
                        </section>
                    </div>

                    {/* RIGHT 4 COLUMNS: Sticky Sidebar */}
                    <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
                        {/* 1. Access Build */}
                        <div className="space-y-3 rounded-md border border-border bg-card p-5">
                            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                                Access Build
                            </p>

                            <div className="space-y-2.5">
                                {project.live_url && (
                                    <a
                                        href={project.live_url}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                    >
                                        <ExternalLink className="size-4" />
                                        <span>Launch Live Demo</span>
                                    </a>
                                )}

                                {!project.repo_url && !project.live_url && (
                                    <div className="rounded-md border border-border bg-background px-3 py-2.5 text-center font-mono text-[11px] text-muted-foreground">
                                        Private / Closed-Source Build
                                    </div>
                                )}

                                {project.repo_url && (
                                    <a
                                        href={project.repo_url}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
                                    >
                                        <GithubIcon className="size-4" />
                                        <span>Inspect Repository</span>
                                        <ArrowUpRight className="size-3.5 text-muted-foreground" />
                                    </a>
                                )}

                                <UpvoteButton
                                    projectId={project.id}
                                    slug={project.slug}
                                    initialCount={project.upvote_count}
                                    initialUpvoted={initialUpvoted}
                                    isApproved={project.is_approved}
                                    isAuthenticated={Boolean(session)}
                                    fullWidth
                                />
                            </div>
                        </div>

                        {/* 2. Collaboration Card */}
                        {project.looking_for_contributors && (
                            <div className="space-y-4 rounded-md border border-foreground/25 bg-card p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                                            <span className="size-1.5 rounded-full bg-primary" />
                                            <span>Open Collaboration</span>
                                        </div>
                                        <h3 className="mt-1 text-sm font-medium text-foreground">
                                            Seeking Contributors
                                        </h3>
                                    </div>
                                    <Users className="size-4 text-primary" />
                                </div>

                                {project.needed_roles.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-xs text-muted-foreground">
                                            Roles needed on this project:
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {project.needed_roles.map((role) => (
                                                <span
                                                    key={role}
                                                    className="rounded-sm border border-border bg-secondary px-2.5 py-1 font-mono text-[11px] text-foreground"
                                                >
                                                    {role}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {project.contact_channel && (
                                    <div className="space-y-1.5 border-t border-border pt-3.5">
                                        <p className="text-xs text-muted-foreground">
                                            Reach out to collaborate:
                                        </p>
                                        <ContactChannelBox channel={project.contact_channel} />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* 3. Specifications */}
                        <div className="space-y-4 rounded-md border border-border bg-card p-5">
                            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                                Specifications
                            </p>

                            <dl className="divide-y divide-border text-xs">
                                <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Building2 className="size-3.5 shrink-0" />
                                        <span>Institution</span>
                                    </dt>
                                    <dd className="text-right font-medium text-foreground">
                                        {getUniversityLabel(project.university)}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Tag className="size-3.5 shrink-0" />
                                        <span>Discipline</span>
                                    </dt>
                                    <dd className="font-mono text-foreground">
                                        {project.category}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Star className="size-3.5 shrink-0" />
                                        <span>GitHub Stars</span>
                                    </dt>
                                    <dd className="font-mono text-foreground">
                                        {project.github_stars.toLocaleString()}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Scale className="size-3.5 shrink-0" />
                                        <span>License</span>
                                    </dt>
                                    <dd className="font-mono text-foreground">
                                        {project.license || "Not Specified"}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <Calendar className="size-3.5 shrink-0" />
                                        <span>Submitted</span>
                                    </dt>
                                    <dd className="font-mono text-foreground">
                                        {formatDate(project.created_at)}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
                                    <dt className="inline-flex items-center gap-2 text-muted-foreground">
                                        <FolderGit2 className="size-3.5 shrink-0" />
                                        <span>Status</span>
                                    </dt>
                                    <dd className="font-mono uppercase text-foreground">
                                        {project.moderation_status}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {/* 4. Tech Stack */}
                        {project.tech_stack.length > 0 && (
                            <div className="space-y-3.5 rounded-md border border-border bg-card p-5">
                                <div className="flex items-center justify-between">
                                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                                        <Layers className="size-3.5" />
                                        <span>Tech Stack</span>
                                    </p>
                                    <span className="font-mono text-[11px] text-muted-foreground">
                                        {project.tech_stack.length}
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                    {project.tech_stack.map((tech) => (
                                        <TechBadge
                                            key={tech}
                                            tech={tech}
                                            size="md"
                                            clickable
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 5. Builder Profile */}
                        {author && (
                            <div className="space-y-4 rounded-md border border-border bg-card p-5">
                                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                                    Built By
                                </p>

                                <Link
                                    href={`/@${author.username}`}
                                    className="flex items-center gap-3.5 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                >
                                    {author.avatar_url ? (
                                        <Image
                                            src={author.avatar_url}
                                            alt={authorDisplayName}
                                            width={44}
                                            height={44}
                                            unoptimized
                                            className="size-11 rounded-md border border-border object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-11 items-center justify-center rounded-md border border-border bg-background font-mono text-xs font-medium text-foreground">
                                            {authorInitials}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {authorDisplayName}
                                        </p>
                                        <p className="truncate font-mono text-xs text-muted-foreground">
                                            @{author.username} · {getUniversityShort(author.university)}
                                        </p>
                                    </div>
                                </Link>

                                {author.bio && (
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {author.bio}
                                    </p>
                                )}

                                {(author.github_url ||
                                    author.linkedin_url ||
                                    author.website_url) && (
                                        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                                            {author.github_url && (
                                                <a
                                                    href={author.github_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <GithubIcon className="size-3.5" />
                                                    <span>GitHub</span>
                                                </a>
                                            )}
                                            {author.linkedin_url && (
                                                <a
                                                    href={author.linkedin_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <LinkedinIcon className="size-3.5" />
                                                    <span>LinkedIn</span>
                                                </a>
                                            )}
                                            {author.website_url && (
                                                <a
                                                    href={author.website_url}
                                                    target="_blank"
                                                    rel="noreferrer noopener"
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                                >
                                                    <Globe className="size-3.5" />
                                                    <span>Website</span>
                                                </a>
                                            )}
                                        </div>
                                    )}
                            </div>
                        )}
                    </aside>
                </div>

                {/* Related Builds */}
                {relatedProjects.length > 0 && (
                    <section className="mt-16 border-t border-border pt-12">
                        <div className="mb-6 flex items-end justify-between gap-4">
                            <div>
                                <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                                    Continue Exploring
                                </p>
                                <h2 className="mt-1 font-serif text-xl font-medium tracking-[0.06em] uppercase text-foreground">
                                    Related Builds
                                </h2>
                            </div>

                            <Link
                                href="/archive"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <span>View Full Archive</span>
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                            {relatedProjects.map((item) => (
                                <article
                                    key={item.id}
                                    className="group flex flex-col overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-foreground/25"
                                >
                                    <Link
                                        href={`/p/${item.slug}`}
                                        className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-background"
                                    >
                                        <Image
                                            src={item.thumbnail_url}
                                            alt={item.title}
                                            fill
                                            unoptimized
                                            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                        />
                                    </Link>

                                    <div className="flex flex-1 flex-col p-4">
                                        <div className="mb-1.5 flex items-center justify-between gap-2">
                                            <span className="font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
                                                {getUniversityShort(item.university)} · {item.category}
                                            </span>
                                            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] text-muted-foreground">
                                                <ChevronUp className="size-3" />
                                                {item.upvote_count}
                                            </span>
                                        </div>

                                        <Link
                                            href={`/p/${item.slug}`}
                                            className="text-sm font-medium text-foreground transition-colors group-hover:text-primary"
                                        >
                                            {item.title}
                                        </Link>

                                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                            {item.tagline}
                                        </p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}