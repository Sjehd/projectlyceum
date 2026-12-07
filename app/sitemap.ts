import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_CONFIG } from "@/config/constants";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_CONFIG.url,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_CONFIG.url}/archive`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/docs/contributing`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_CONFIG.url}/docs/governance`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_CONFIG.url}/docs/security`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_CONFIG.url}/docs/license`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_CONFIG.url}/discord`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return entries;

  try {
    const supabase = createClient(url, key);
    const [projectsResult, profilesResult] = await Promise.all([
      supabase
        .from("projects")
        .select("slug, updated_at")
        .eq("is_approved", true)
        .limit(1000),
      supabase
        .from("profiles")
        .select("username, updated_at")
        .limit(1000),
    ]);

    if (!projectsResult.error) {
      for (const project of projectsResult.data ?? []) {
        entries.push({
          url: `${SITE_CONFIG.url}/p/${project.slug}`,
          lastModified: project.updated_at
            ? new Date(project.updated_at)
            : undefined,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }

    if (!profilesResult.error) {
      for (const profile of profilesResult.data ?? []) {
        entries.push({
          url: `${SITE_CONFIG.url}/@${profile.username}`,
          lastModified: profile.updated_at
            ? new Date(profile.updated_at)
            : undefined,
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // Sitemap generation must remain available when Supabase is unreachable.
  }

  return entries;
}
