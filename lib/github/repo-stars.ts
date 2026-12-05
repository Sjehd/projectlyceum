const REPO_API_URL =
  "https://api.github.com/repos/projectlyceum/projectlyceum";

export function formatStarCount(count: number): string {
  if (count >= 1000) {
    const formatted = (count / 1000).toFixed(count >= 10000 ? 0 : 1);
    return `${formatted.replace(/\.0$/, "")}k`;
  }
  return count.toLocaleString("en-US");
}

export async function getProjectLyceumStars(): Promise<number | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Project-Lyceum-App",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const response = await fetch(REPO_API_URL, {
      headers,
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { stargazers_count?: unknown };
    return typeof data.stargazers_count === "number" &&
      Number.isFinite(data.stargazers_count)
      ? data.stargazers_count
      : null;
  } catch {
    return null;
  }
}