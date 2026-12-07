import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatRepoNameToTitle } from "@/lib/utils/slug";
import { normalizeTechTag } from "@/config/tech-stack";

function parseGitHubRepoUrl(
  rawUrl: string
): { owner: string; repo: string } | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const parsed = new URL(normalized);

    if (
      parsed.hostname !== "github.com" &&
      parsed.hostname !== "www.github.com"
    ) {
      return null;
    }

    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");

    if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
      return null;
    }

    return { owner, repo };
  } catch {
    return null;
  }
}

function getGitHubHeaders(accept = "application/vnd.github+json"): HeadersInit {
  const headers: Record<string, string> = {
    Accept: accept,
    "User-Agent": "Project-Lyceum-App",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}

function cleanReadmeToExcerpt(rawMarkdown: string): string {
  const cleaned = rawMarkdown
    // Remove HTML tags (badges, aligned headers, raw imgs)
    .replace(/<[^>]+>/g, " ")
    // Remove markdown badge images [![...](...)](...)
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "")
    // Remove standalone markdown images ![...](...)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    // Convert markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    // Collapse excess blank lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length <= 2400) return cleaned;
  return `${cleaned.slice(0, 2397).trim()}...`;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const urlParam = searchParams.get("url") || "";
  if (urlParam.length > 300) {
    return NextResponse.json(
      { error: "Repository URL must be 300 characters or fewer." },
      { status: 400 }
    );
  }

  const parsed = parseGitHubRepoUrl(urlParam);

  if (!parsed) {
    return NextResponse.json(
      { error: "Enter a valid GitHub repository URL (e.g., https://github.com/user/repo)." },
      { status: 400 }
    );
  }

  const { owner, repo } = parsed;
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(repo)}`;

  try {
    const signal = AbortSignal.timeout(8000);
    const [repoRes, langsRes, readmeRes] = await Promise.all([
      fetch(baseUrl, {
        headers: getGitHubHeaders(),
        cache: "no-store",
        signal,
      }),
      fetch(`${baseUrl}/languages`, {
        headers: getGitHubHeaders(),
        cache: "no-store",
        signal,
      }),
      fetch(`${baseUrl}/readme`, {
        headers: getGitHubHeaders("application/vnd.github.raw+json"),
        cache: "no-store",
        signal,
      }),
    ]);

    if (repoRes.status === 404) {
      return NextResponse.json(
        { error: "Repository not found or it is private. Make sure the repo is public." },
        { status: 404 }
      );
    }

    if (repoRes.status === 403) {
      return NextResponse.json(
        { error: "GitHub API rate limit hit. Please try again shortly or fill details manually." },
        { status: 429 }
      );
    }

    if (!repoRes.ok) {
      return NextResponse.json(
        { error: "Unable to fetch repository metadata from GitHub." },
        { status: repoRes.status }
      );
    }

    const repoData = (await repoRes.json()) as {
      name: string;
      full_name: string;
      html_url: string;
      description: string | null;
      homepage: string | null;
      language: string | null;
      topics?: string[];
      stargazers_count: number;
      license?: { spdx_id?: string | null; name?: string | null } | null;
    };

    const langObj: Record<string, number> = langsRes.ok
      ? ((await langsRes.json()) as Record<string, number>)
      : {};

    const topLanguages = Object.keys(langObj).slice(0, 5);
    const topics = (repoData.topics ?? [])
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 24)
      .slice(0, 6);

    // Deduplicate languages + topics case-insensitively (max 10 tags)
    const seen = new Set<string>();
    const techStack: string[] = [];
    for (const item of [...topLanguages, ...topics]) {
      const normalized = normalizeTechTag(item);
      const key = normalized.toLowerCase();
      if (!seen.has(key) && techStack.length < 10) {
        seen.add(key);
        techStack.push(normalized);
      }
    }

    const rawReadme = readmeRes.ok ? await readmeRes.text() : "";
    const readmeExcerpt = rawReadme ? cleanReadmeToExcerpt(rawReadme) : "";

    const liveUrl =
      repoData.homepage && /^https?:\/\//i.test(repoData.homepage.trim())
        ? repoData.homepage.trim()
        : "";

    const license =
      repoData.license?.spdx_id && repoData.license.spdx_id !== "NOASSERTION"
        ? repoData.license.spdx_id
        : null;

    return NextResponse.json({
      title: formatRepoNameToTitle(repoData.name),
      tagline: (repoData.description || "").trim().slice(0, 140),
      description: readmeExcerpt,
      repo_url: repoData.html_url,
      live_url: liveUrl,
      tech_stack: techStack,
      github_stars: repoData.stargazers_count || 0,
      license,
      full_name: repoData.full_name,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      return NextResponse.json(
        { error: "GitHub took too long to respond. Please try again." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "Network error while contacting GitHub." },
      { status: 500 }
    );
  }
}