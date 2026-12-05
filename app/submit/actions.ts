"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generateSlug } from "@/lib/utils/slug";
import { normalizeTechTag } from "@/config/tech-stack";
import { notifyBdflSubmission } from "@/lib/notifications/discord";
import {
  projectSubmissionSchema,
  type ProjectSubmissionInput,
} from "@/lib/validations/project";

export interface SubmitProjectActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  project?: {
    id: string;
    slug: string;
    title: string;
  };
}

export async function submitProjectAction(
  payload: ProjectSubmissionInput
): Promise<SubmitProjectActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session expired. Please sign in again to submit.",
    };
  }

  const parsed = projectSubmissionSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ||
        "Please check the highlighted fields.",
      fieldErrors,
    };
  }

  const data = parsed.data;
  const normalizedTechStack = Array.from(
    new Map(
      data.tech_stack.map((tag: string) => {
        const normalized = normalizeTechTag(tag);
        return [normalized.toLowerCase(), normalized] as const;
      })
    ).values()
  );

  // Retry only on the unique slug constraint to handle concurrent submissions.
  const baseSlug = generateSlug(data.title);
  let inserted: { id: string; slug: string; title: string } | null = null;
  let insertError: { code?: string; message: string } | null = null;

  for (let attempt = 0; attempt <= 5; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug.slice(0, 50)}-${crypto
            .randomUUID()
            .replace(/-/g, "")
            .slice(0, 6)}`;

    const result = await supabase
      .from("projects")
      .insert({
        slug,
        owner_id: user.id,
        title: data.title,
        tagline: data.tagline,
        description: data.description,
        thumbnail_url: data.thumbnail_url,
        repo_url: data.repo_url || null,
        live_url: data.live_url || null,
        university: data.university,
        category: data.category,
        tech_stack: normalizedTechStack,
        github_stars: data.github_stars,
        license: data.license || null,
        looking_for_contributors: data.looking_for_contributors,
        needed_roles: data.looking_for_contributors ? data.needed_roles : [],
        contact_channel: data.looking_for_contributors
          ? data.contact_channel || null
          : null,
        is_approved: false,
        moderation_status: "pending",
      })
      .select("id, slug, title")
      .single();

    if (!result.error && result.data) {
      inserted = result.data;
      break;
    }

    insertError = result.error;
    if (insertError?.code !== "23505") break;
  }

  if (!inserted) {
    return {
      success: false,
      error: insertError?.code === "23505"
        ? "We couldn't create a unique project link. Please try again."
        : insertError?.message || "Failed to save your project. Please try again.",
    };
  }

  // Helpful profile sync: if user's profile is still default 'independent', update to selected university
  if (data.university !== "independent") {
    await supabase
      .from("profiles")
      .update({ university: data.university })
      .eq("id", user.id)
      .eq("university", "independent");
  }

  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/submit");
  revalidatePath("/admin");
  revalidatePath("/admin/queue");

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  await notifyBdflSubmission({
    event: "submitted",
    title: inserted.title,
    slug: inserted.slug,
    tagline: data.tagline,
    university: data.university,
    category: data.category,
    username: profile?.username || "builder",
    repoUrl: data.repo_url || null,
    lookingForContributors: data.looking_for_contributors,
  });

  return {
    success: true,
    project: {
      id: inserted.id,
      slug: inserted.slug,
      title: inserted.title,
    },
  };
}