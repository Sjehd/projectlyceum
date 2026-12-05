import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronUp, Sparkles, Star, Users } from "lucide-react";
import { getUniversityShort } from "@/config/constants";
import type { ProjectCardItem } from "@/types/database";
import { TechBadge } from "@/components/ui/tech-badge";

interface ProjectCardProps {
  project: ProjectCardItem;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-border bg-card transition-colors duration-200 hover:border-foreground/25">
      {/* 16:9 Thumbnail Frame */}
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

        {/* Status Badges Overlay */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {project.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-foreground/30 bg-background/90 px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase text-foreground backdrop-blur-sm">
              <Sparkles className="size-2.5 text-primary" />
              Featured
            </span>
          )}
          {project.looking_for_contributors && (
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/20 bg-background/90 px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase text-foreground backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-primary" />
              Seeking Contributors
            </span>
          )}
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
            {getUniversityShort(project.university)} · {project.category}
          </span>

          <span
            title="Upvotes"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
          >
            <ChevronUp className="size-3" />
            {project.upvote_count}
          </span>
        </div>

        <Link
          href={`/p/${project.slug}`}
          className="line-clamp-2 text-base font-medium tracking-tight text-foreground transition-colors group-hover:text-primary"
        >
          {project.title}
        </Link>

        <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-relaxed text-muted-foreground">
          {project.tagline}
        </p>

        {/* Tech Stack Pills */}
        {project.tech_stack.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.tech_stack.slice(0, 4).map((tech) => (
              <TechBadge key={tech} tech={tech} size="sm" clickable />
            ))}
            {project.tech_stack.length > 4 && (
              <span className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/70">
                +{project.tech_stack.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Needed Roles Indicator */}
        {project.looking_for_contributors &&
          project.needed_roles.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
              <Users className="size-3 shrink-0 text-muted-foreground" />
              {project.needed_roles.slice(0, 2).map((role) => (
                <span
                  key={role}
                  className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                >
                  {role}
                </span>
              ))}
              {project.needed_roles.length > 2 && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  +{project.needed_roles.length - 2}
                </span>
              )}
            </div>
          )}

        {/* Footer */}
        <div className="mt-auto flex min-w-0 items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          {project.profiles?.username ? (
            <Link
              href={`/@${project.profiles.username}`}
              className="truncate font-mono text-[11px] transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              @{project.profiles.username}
            </Link>
          ) : (
            <span className="truncate font-mono text-[11px]">builder</span>
          )}

          <div className="flex shrink-0 items-center gap-3">
            {project.github_stars > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                <Star className="size-3" />
                {project.github_stars}
              </span>
            )}
            {project.repo_url ? (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
              >
                <span>Source</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : project.live_url ? (
              <a
                href={project.live_url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
              >
                <span>Demo</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : (
              <Link
                href={`/p/${project.slug}`}
                className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
              >
                <span>Inspect</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}