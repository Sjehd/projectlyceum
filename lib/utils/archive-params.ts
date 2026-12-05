import {
  CONTRIBUTOR_ROLES,
  PROJECT_CATEGORIES,
  UNIVERSITIES,
} from "@/config/constants";
import { normalizeTechTag } from "@/config/tech-stack";

export const ARCHIVE_PAGE_SIZE = 12;

export type ArchiveSortOption = "featured" | "newest" | "upvotes" | "stars";

export interface ArchiveFilters {
  q: string;
  tech: string;
  uni: string;
  cat: string;
  role: string;
  contributors: boolean;
  featured: boolean;
  sort: ArchiveSortOption;
  page: number;
}

export interface ArchiveFacets {
  totalApproved: number;
  contributorsCount: number;
  featuredCount: number;
  byUniversity: Record<string, number>;
  byCategory: Record<string, number>;
}

const VALID_SORTS: ArchiveSortOption[] = [
  "featured",
  "newest",
  "upvotes",
  "stars",
];

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parseArchiveSearchParams(
  raw: Record<string, string | string[] | undefined>
): ArchiveFilters {
  const q = firstParam(raw.q).trim().slice(0, 100);
  const tech = normalizeTechTag(
    firstParam(raw.tech).trim().slice(0, 32)
  );

  const rawUni = firstParam(raw.uni).trim();
  const uni = UNIVERSITIES.some((u) => u.id === rawUni) ? rawUni : "";

  const rawCat = firstParam(raw.cat).trim();
  const cat = (PROJECT_CATEGORIES as readonly string[]).includes(rawCat)
    ? rawCat
    : "";

  const rawRole = firstParam(raw.role).trim();
  const role = (CONTRIBUTOR_ROLES as readonly string[]).includes(rawRole)
    ? rawRole
    : "";

  const rawContributors = firstParam(raw.contributors).trim().toLowerCase();
  const contributors = rawContributors === "1" || rawContributors === "true";

  const rawFeatured = firstParam(raw.featured).trim().toLowerCase();
  const featured = rawFeatured === "1" || rawFeatured === "true";

  const rawSort = firstParam(raw.sort).trim() as ArchiveSortOption;
  const sort: ArchiveSortOption = VALID_SORTS.includes(rawSort)
    ? rawSort
    : "featured";

  const parsedPage = Number.parseInt(firstParam(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return {
    q,
    tech,
    uni,
    cat,
    role,
    contributors,
    featured,
    sort,
    page,
  };
}

export function buildArchiveHref(
  current: ArchiveFilters,
  overrides: Partial<ArchiveFilters>
): string {
  const next: ArchiveFilters = {
    ...current,
    ...overrides,
  };

  // Reset to page 1 whenever any filter/sort changes (unless page is explicitly overridden)
  if (!("page" in overrides)) {
    next.page = 1;
  }

  const params = new URLSearchParams();

  if (next.q.trim()) params.set("q", next.q.trim());
  if (next.tech) params.set("tech", next.tech);
  if (next.uni) params.set("uni", next.uni);
  if (next.cat) params.set("cat", next.cat);
  if (next.role) params.set("role", next.role);
  if (next.contributors) params.set("contributors", "1");
  if (next.featured) params.set("featured", "1");
  if (next.sort !== "featured") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));

  const qs = params.toString();
  return qs ? `/archive?${qs}` : "/archive";
}

export function countActiveFilters(filters: ArchiveFilters): number {
  let count = 0;
  if (filters.q) count++;
  if (filters.tech) count++;
  if (filters.uni) count++;
  if (filters.cat) count++;
  if (filters.role) count++;
  if (filters.contributors) count++;
  if (filters.featured) count++;
  return count;
}

export function countDrawerFilters(filters: ArchiveFilters): number {
  let count = 0;
  if (filters.tech) count++;
  if (filters.uni) count++;
  if (filters.cat) count++;
  if (filters.role) count++;
  if (filters.contributors) count++;
  if (filters.featured) count++;
  return count;
}