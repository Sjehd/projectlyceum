"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generateSlug } from "@/lib/utils/slug";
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

  // Generate unique URL-safe slug
  const baseSlug = generateSlug(data.title);
  const { data: existingSlug } = await supabase
    .from("projects")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  const finalSlug = existingSlug
    ? `${baseSlug.slice(0, 50)}-${Math.random().toString(36).slice(2, 6)}`
    : baseSlug;

  // Insert project (DB Trigger enforces is_approved = false & moderation_status = 'pending' for builders)
  const { data: inserted, error: insertError } = await supabase
    .from("projects")
    .insert({
      slug: finalSlug,
      owner_id: user.id,
      title: data.title,
      tagline: data.tagline,
      description: data.description,
      thumbnail_url: data.thumbnail_url,
      repo_url: data.repo_url,
      live_url: data.live_url || null,
      university: data.university,
      category: data.category,
      tech_stack: data.tech_stack,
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

  if (insertError || !inserted) {
    return {
      success: false,
      error:
        insertError?.message ||
        "Failed to save your project. Please try again.",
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
  revalidatePath("/submit");
  revalidatePath("/admin");

  return {
    success: true,
    project: {
      id: inserted.id,
      slug: inserted.slug,
      title: inserted.title,
    },
  };
}