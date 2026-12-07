import { z } from "zod";
import { normalizeTechTag } from "@/config/tech-stack";
import {
  CONTRIBUTOR_ROLES,
  PROJECT_CATEGORIES,
  UNIVERSITIES,
} from "@/config/constants";
import { isHttpUrl } from "@/lib/utils/url";

const validUniversityIds = UNIVERSITIES.map((u) => u.id) as [
  string,
  ...string[],
];
const validCategories = [...PROJECT_CATEGORIES] as [string, ...string[]];
const validRoles = [...CONTRIBUTOR_ROLES] as [string, ...string[]];

export const projectSubmissionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Project title must be at least 2 characters.")
      .max(80, "Project title cannot exceed 80 characters."),
    tagline: z
      .string()
      .trim()
      .min(8, "Tagline must be at least 8 characters.")
      .max(140, "Tagline cannot exceed 140 characters."),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters.")
      .max(5000, "Description cannot exceed 5,000 characters."),
    thumbnail_url: z
      .string()
      .trim()
      .max(300, "Thumbnail URL cannot exceed 300 characters.")
      .refine(isHttpUrl, "Please upload a valid HTTP or HTTPS thumbnail URL."),
    repo_url: z
      .string()
      .trim()
      .max(300, "Repository URL cannot exceed 300 characters.")
      .refine(
        (val) => val === "" || isHttpUrl(val),
        "Repository URL must start with https:// or http://."
      )
      .optional()
      .default(""),
    live_url: z
      .string()
      .trim()
      .max(300, "Live URL cannot exceed 300 characters.")
      .refine(
        (val) => val === "" || isHttpUrl(val),
        "Live URL must start with https:// or http://."
      )
      .optional()
      .default(""),
    university: z.enum(validUniversityIds),
    category: z.enum(validCategories),
    tech_stack: z
      .array(z.string().trim().min(1).max(32))
      .min(1, "Add at least one technology (e.g., Next.js, Python, Rust).")
      .max(12, "You can add up to 12 technologies.")
      .transform((tags) => {
        const seen = new Set<string>();
        return tags.reduce<string[]>((normalized, raw) => {
          const tag = normalizeTechTag(raw);
          const key = tag.toLowerCase();
          if (tag && !seen.has(key)) {
            seen.add(key);
            normalized.push(tag);
          }
          return normalized;
        }, []);
      }),
    github_stars: z.number().int().min(0).default(0),
    license: z.string().trim().max(40).nullable().optional(),
    looking_for_contributors: z.boolean().default(false),
    needed_roles: z
      .array(z.enum(validRoles))
      .max(8, "Select up to 8 contributor roles.")
      .default([]),
    contact_channel: z
      .string()
      .trim()
      .max(200, "Contact channel cannot exceed 200 characters.")
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (data.looking_for_contributors && data.needed_roles.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["needed_roles"],
        message: "Select at least one role you are looking for.",
      });
    }
  });

export type ProjectSubmissionInput = z.infer<typeof projectSubmissionSchema>;