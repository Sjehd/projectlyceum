import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  FileCode2,
  FileText,
  Scale,
  Shield,
  Users,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/constants";
import { GithubIcon } from "@/components/icons/social-icons";
import { MarkdownRenderer } from "@/components/projects/markdown-renderer";
import {
  REPO_DOCS,
  fetchGitHubDoc,
  getRepoDocMeta,
  type DocSlug,
} from "@/lib/github/docs";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

export function generateStaticParams(): Array<{ slug: DocSlug }> {
  return REPO_DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = getRepoDocMeta(slug);

  if (!meta) {
    return {
      title: "Document Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: `${meta.title} | ${SITE_CONFIG.name}`,
      description: meta.description,
      url: `${SITE_CONFIG.url}/docs/${meta.slug}`,
      siteName: SITE_CONFIG.name,
      type: "article",
    },
  };
}

function DocIcon({ slug, className }: { slug: DocSlug; className?: string }) {
  switch (slug) {
    case "contributing":
      return <FileCode2 className={className} />;
    case "governance":
      return <Users className={className} />;
    case "security":
      return <Shield className={className} />;
    case "license":
      return <Scale className={className} />;
  }
}

export default async function RepoDocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = getRepoDocMeta(slug);

  if (!meta) {
    notFound();
  }

  const { content, error } = await fetchGitHubDoc(meta.slug);

  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Top Breadcrumb Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              <span>Home</span>
            </Link>
            <span className="text-border">/</span>
            <span className="font-mono text-[11px] uppercase">Docs</span>
            <span className="text-border">/</span>
            <span className="font-mono text-foreground">{meta.filename}</span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={meta.rawUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <FileText className="size-3.5" />
              <span>Raw</span>
            </a>
            <a
              href={meta.githubUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <GithubIcon className="size-3.5 text-foreground" />
              <span>View on GitHub</span>
              <ArrowUpRight className="size-3" />
            </a>
          </div>
        </div>

        {/* 12-Column Architectural Reader Layout */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Sticky Docs Rail (3 cols) */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-3">
            <nav
              aria-label="Open-source documentation"
              className="rounded-md border border-border bg-card p-3 space-y-1"
            >
              <p className="px-2.5 pb-2 pt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                Open Source &amp; Legal
              </p>

              {REPO_DOCS.map((doc) => {
                const active = doc.slug === meta.slug;
                return (
                  <Link
                    key={doc.slug}
                    href={`/docs/${doc.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-xs transition-colors",
                      active
                        ? "border-foreground/30 bg-secondary font-medium text-foreground"
                        : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-background/70 hover:text-foreground"
                    )}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <DocIcon
                        slug={doc.slug}
                        className={cn(
                          "size-3.5 shrink-0",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span className="truncate">{doc.navLabel}</span>
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground/70">
                      {doc.format === "markdown" ? "MD" : "TXT"}
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Live Sync Indicator Card */}
            <div className="rounded-md border border-border bg-card p-4 space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] uppercase text-foreground">
                <span className="size-1.5 rounded-full bg-primary" />
                <span>Synced with main</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Rendered directly from{" "}
                <span className="font-mono text-foreground">
                  {meta.filename}
                </span>{" "}
                in the public Project Lyceum repository.
              </p>
            </div>
          </aside>

          {/* Right Document Reader Surface (9 cols) */}
          <article className="space-y-6 lg:col-span-9">
            {/* Editorial Document Header */}
            <header className="rounded-md border border-border bg-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                  <DocIcon slug={meta.slug} className="size-3 text-primary" />
                  <span>{meta.eyebrow}</span>
                </span>
                <span className="rounded-sm border border-border bg-background px-2 py-1 font-mono text-[10px] text-muted-foreground">
                  {meta.filename}
                </span>
              </div>

              <h1 className="mt-4 font-serif text-2xl font-medium tracking-[0.04em] text-foreground sm:text-4xl">
                {meta.title}
              </h1>

              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {meta.description}
              </p>
            </header>

            {/* License Quick Summary Strip (Only on /docs/license) */}
            {meta.slug === "license" && (
              <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
                <div className="bg-card p-5 space-y-2">
                  <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-foreground">
                    Permissions
                  </p>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    <li className="inline-flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>Commercial &amp; private use</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>Modification &amp; distribution</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>Patent use grant</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-card p-5 space-y-2">
                  <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-foreground">
                    Conditions
                  </p>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>Disclose source (incl. network use)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>Same license (AGPL-3.0)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3 text-primary" />
                      <span>State changes &amp; copyright notice</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-card p-5 space-y-2">
                  <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-foreground">
                    Limitations
                  </p>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    <li>No liability</li>
                    <li>No warranty</li>
                    <li>No trademark use grant</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Document Body */}
            <section className="rounded-md border border-border bg-card p-6 sm:p-8">
              {error || !content ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
                    <AlertTriangle className="size-5 text-muted-foreground" />
                  </div>
                  <h2 className="font-serif text-lg font-medium text-foreground">
                    Could not load {meta.filename}
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">
                    {error || "The document content is temporarily unavailable."}
                  </p>
                  <a
                    href={meta.githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    <span>Read directly on GitHub</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              ) : meta.format === "markdown" ? (
                <MarkdownRenderer content={content} />
              ) : (
                <div className="overflow-x-auto rounded-md border border-border bg-background p-5 sm:p-7">
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-muted-foreground">
                    {content}
                  </pre>
                </div>
              )}
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}