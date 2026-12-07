export const SITE_CONFIG = {
  name: "Project Lyceum",
  tagline: "Start Before You’re Ready.",
  description:
    "An open-source sanctuary for Sri Lankan university student builders and independent makers to showcase projects and recruit collaborators.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://projectlyceum.pages.dev",
  githubOrg: "https://github.com/projectlyceum",
  githubRepo: "https://github.com/projectlyceum/projectlyceum",
  discordInvite: "https://discord.gg/BEGcVVduXz",
  discordInviteCode: "BEGcVVduXz",
} as const;

export const UNIVERSITIES = [
  { id: "independent", label: "Independent / Self-Taught", short: "Independent" },
  { id: "ucsc", label: "University of Colombo (UCSC)", short: "UCSC" },
  { id: "uom", label: "University of Moratuwa", short: "UoM" },
  { id: "uop", label: "University of Peradeniya", short: "UoP" },
  { id: "sliit", label: "SLIIT", short: "SLIIT" },
  { id: "iit", label: "Informatics Institute of Technology (IIT)", short: "IIT" },
  { id: "nsbm", label: "NSBM Green University", short: "NSBM" },
  { id: "kdu", label: "Kotelawala Defence University (KDU)", short: "KDU" },
  { id: "usj", label: "University of Sri Jayewardenepura", short: "USJ" },
  { id: "uok", label: "University of Kelaniya", short: "UoK" },
  { id: "uor", label: "University of Ruhuna", short: "UoR" },
  { id: "rusl", label: "Rajarata University of Sri Lanka", short: "RUSL" },
  { id: "susl", label: "Sabaragamuwa University of Sri Lanka", short: "SUSL" },
  { id: "other", label: "Other Sri Lankan Institute", short: "Other" },
] as const;

export const PROJECT_CATEGORIES = [
  "Web",
  "AI / ML",
  "Systems & DevTools",
  "Cybersecurity",
  "Mobile",
  "Hardware & IoT",
  "Open Source Library",
  "Design & Creative",
] as const;

export const CONTRIBUTOR_ROLES = [
  "Frontend",
  "Backend",
  "Full-Stack",
  "UI/UX Design",
  "AI / Data",
  "Mobile",
  "DevOps / Security",
  "Hardware / Embedded",
  "Documentation",
] as const;

export type UniversityId = (typeof UNIVERSITIES)[number]["id"];
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type ContributorRole = (typeof CONTRIBUTOR_ROLES)[number];

export function getUniversityShort(id: string): string {
  const match = UNIVERSITIES.find((u) => u.id === id);
  return match ? match.short : id.toUpperCase();
}