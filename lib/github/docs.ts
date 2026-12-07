import { SITE_CONFIG } from "@/config/constants";

const RAW_BASE_URL =
  "https://raw.githubusercontent.com/projectlyceum/projectlyceum/refs/heads/main";
const BLOB_BASE_URL = `${SITE_CONFIG.githubRepo}/blob/main`;

export type DocSlug = "contributing" | "governance" | "security" | "license";

export interface RepoDocMeta {
  slug: DocSlug;
  filename: string;
  navLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  format: "markdown" | "plain";
  rawUrl: string;
  githubUrl: string;
}

export const REPO_DOCS: readonly RepoDocMeta[] = [
  {
    slug: "contributing",
    filename: "CONTRIBUTING.md",
    navLabel: "Contribute",
    eyebrow: "Open-Source Guide",
    title: "Contributing to Project Lyceum",
    description:
      "Local setup, Monochrome Stone & Marble design rules, commit conventions, and pull request workflow for Sri Lankan builders.",
    format: "markdown",
    rawUrl: `${RAW_BASE_URL}/CONTRIBUTING.md`,
    githubUrl: `${BLOB_BASE_URL}/CONTRIBUTING.md`,
  },
  {
    slug: "governance",
    filename: "GOVERNANCE.md",
    navLabel: "Governance",
    eyebrow: "Project Charter",
    title: "Governance & Moderation Model",
    description:
      "How Project Lyceum balances open-source community contributions with curated moderation, staff roles, and audit transparency.",
    format: "markdown",
    rawUrl: `${RAW_BASE_URL}/GOVERNANCE.md`,
    githubUrl: `${BLOB_BASE_URL}/GOVERNANCE.md`,
  },
  {
    slug: "security",
    filename: "SECURITY.md",
    navLabel: "Security",
    eyebrow: "Trust & Safety",
    title: "Security Policy",
    description:
      "How to report security vulnerabilities privately, scope of coverage, and maintainer response timelines.",
    format: "markdown",
    rawUrl: `${RAW_BASE_URL}/SECURITY.md`,
    githubUrl: `${BLOB_BASE_URL}/SECURITY.md`,
  },
  {
    slug: "license",
    filename: "LICENSE",
    navLabel: "License (AGPL-3.0)",
    eyebrow: "Legal & Copyleft",
    title: "GNU Affero General Public License v3.0",
    description:
      "The complete GNU AGPL-3.0 license text governing the Project Lyceum source code and derivative network services.",
    format: "plain",
    rawUrl: `${RAW_BASE_URL}/LICENSE`,
    githubUrl: `${BLOB_BASE_URL}/LICENSE`,
  },
] as const;

export function getRepoDocMeta(slug: string): RepoDocMeta | null {
  const normalized = slug.toLowerCase().trim();
  return REPO_DOCS.find((doc) => doc.slug === normalized) ?? null;
}

/**
 * Rewrites relative repository links inside GitHub Markdown files
 * (e.g., `(GOVERNANCE.md)` or `(README.md#local-development)`)
 * into valid absolute links so they work cleanly inside MarkdownRenderer.
 */
function normalizeRelativeMarkdownLinks(markdown: string): string {
  const siteBase = SITE_CONFIG.url.replace(/\/+$/, "");

  const internalMap: Record<string, string> = {
    "contributing.md": `${siteBase}/docs/contributing`,
    "governance.md": `${siteBase}/docs/governance`,
    "security.md": `${siteBase}/docs/security`,
    license: `${siteBase}/docs/license`,
  };

  return markdown.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (fullMatch, label: string, target: string) => {
      if (/^(https?:\/\/|mailto:|#)/i.test(target)) {
        return fullMatch;
      }

      const [rawPath, hash] = target.replace(/^\.\//, "").split("#");
      const key = rawPath.toLowerCase();

      if (internalMap[key]) {
        return `[${label}](${internalMap[key]}${hash ? `#${hash}` : ""})`;
      }

      return `[${label}](${BLOB_BASE_URL}/${rawPath}${hash ? `#${hash}` : ""})`;
    }
  );
}

/**
 * Strips the leading `# Title` heading from Markdown docs because
 * the page header already renders the editorial Cinzel H1.
 */
function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^\uFEFF?\s*#\s+[^\n]+\n+/, "").trim();
}

export interface FetchedRepoDoc {
  meta: RepoDocMeta;
  content: string | null;
  error: string | null;
}

export async function fetchGitHubDoc(
  slug: DocSlug
): Promise<FetchedRepoDoc> {
  const meta = getRepoDocMeta(slug);
  if (!meta) {
    return {
      meta: REPO_DOCS[0],
      content: null,
      error: "Document not found.",
    };
  }

  try {
    const response = await fetch(meta.rawUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "text/plain; charset=utf-8",
        "User-Agent": "Project-Lyceum-App",
      },
    });

    if (!response.ok) {
      return {
        meta,
        content: null,
        error: `GitHub returned HTTP ${response.status} while loading ${meta.filename}.`,
      };
    }

    const rawText = await response.text();
    const content =
      meta.format === "markdown"
        ? normalizeRelativeMarkdownLinks(stripLeadingH1(rawText))
        : rawText.trim();

    return {
      meta,
      content,
      error: null,
    };
  } catch {
    return {
      meta,
      content: null,
      error: `Unable to fetch ${meta.filename} from GitHub right now.`,
    };
  }
}