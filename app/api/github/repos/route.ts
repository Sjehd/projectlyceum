import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export function normalizeRepoUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");
}

export interface GitHubRepoSummary {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  updated_at: string;
}

function getGitHubUsername(value: string): string | null {
  const username = value.trim();
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username)
    ? username
    : null;
}

function getGitHubUsernameFromUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      (url.hostname !== "github.com" && url.hostname !== "www.github.com")
    ) {
      return null;
    }

    return getGitHubUsername(url.pathname.split("/").filter(Boolean)[0] ?? "");
  } catch {
    return null;
  }
}

function getGitHubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Project-Lyceum-App",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Extract GitHub username from profile or OAuth user metadata
  const { data: profile } = await supabase
    .from("profiles")
    .select("github_url")
    .eq("id", user.id)
    .maybeSingle();

  let githubUsername = getGitHubUsername(
    (user.user_metadata?.user_name as string | undefined) || ""
  );

  if (!githubUsername && profile?.github_url) {
    githubUsername = getGitHubUsernameFromUrl(profile.github_url);
  }

  if (!githubUsername) {
    return NextResponse.json({
      username: null,
      repos: [],
      hiddenImportedCount: 0,
    });
  }

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(
        githubUsername
      )}/repos?sort=updated&per_page=24&type=owner`,
      {
        headers: getGitHubHeaders(),
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!response.ok) {
      if (response.status === 403) {
        return NextResponse.json(
          {
            error:
              "GitHub API rate limit reached temporarily. You can still paste a repo URL or fill fields manually.",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: "Could not load your GitHub repositories." },
        { status: response.status }
      );
    }

    const rawRepos = (await response.json()) as GitHubRepoSummary[];
    const { data: submittedRows } = await supabase
      .from("projects")
      .select("repo_url")
      .eq("owner_id", user.id)
      .not("repo_url", "is", null);

    const submittedSet = new Set(
      (submittedRows ?? [])
        .map((row) => normalizeRepoUrl(row.repo_url ?? ""))
        .filter(Boolean)
    );

    const nonForkRepos = rawRepos.filter((repo) => !repo.fork);
    const visibleRepos = nonForkRepos.filter(
      (repo) => !submittedSet.has(normalizeRepoUrl(repo.html_url))
    );
    const hiddenImportedCount = nonForkRepos.length - visibleRepos.length;
    const repos = visibleRepos
      .map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        html_url: repo.html_url,
        description: repo.description,
        language: repo.language,
        stargazers_count: repo.stargazers_count,
        updated_at: repo.updated_at,
      }))
      .slice(0, 18);
    return NextResponse.json({
      username: githubUsername,
      repos,
      hiddenImportedCount,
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
      { error: "Failed to connect to GitHub." },
      { status: 500 }
    );
  }
}