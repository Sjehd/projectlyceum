import { z } from "zod";
import { UNIVERSITIES } from "@/config/constants";
import { isHttpUrl } from "@/lib/utils/url";

const validUniversityIds = UNIVERSITIES.map((u) => u.id) as [
  string,
  ...string[],
];

const optionalUrlSchema = z
  .string()
  .trim()
  .max(200, "URL cannot exceed 200 characters.")
  .refine(
    (val) => val === "" || isHttpUrl(val),
    "URL must start with https:// or http://."
  )
  .optional()
  .default("");

export const profileUpdateSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters.")
    .max(40, "Username cannot exceed 40 characters.")
    .regex(
      /^[a-z0-9][a-z0-9_-]{1,38}[a-z0-9]$/,
      "Use lowercase letters, numbers, hyphens, or underscores (must start and end with a letter or number)."
    ),
  full_name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(80, "Display name cannot exceed 80 characters."),
  bio: z
    .string()
    .trim()
    .max(280, "Bio cannot exceed 280 characters.")
    .optional()
    .default(""),
  university: z.enum(validUniversityIds),
  github_url: optionalUrlSchema,
  linkedin_url: optionalUrlSchema,
  website_url: optionalUrlSchema,
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;