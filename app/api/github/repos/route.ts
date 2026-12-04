import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

  let githubUsername =
    (user.user_metadata?.user_name as string | undefined) || "";

  if (!githubUsername && profile?.github_url) {
    const match = profile.github_url.match(/github\.com\/([^/?#]+)/i);
    if (match?.[1]) {
      githubUsername = match[1];
    }
  }

  if (!githubUsername) {
    return NextResponse.json({ username: null, repos: [] });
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
    const repos = rawRepos
      .filter((repo) => !repo.fork)
      .slice(0, 18)
      .map((repo) => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        html_url: repo.html_url,
        description: repo.description,
        language: repo.language,
        stargazers_count: repo.stargazers_count,
        updated_at: repo.updated_at,
      }));

    return NextResponse.json({ username: githubUsername, repos });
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