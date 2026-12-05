"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  projectSubmissionSchema,
  type ProjectSubmissionInput,
} from "@/lib/validations/project";
import type { ModerationStatus } from "@/types/database";
import { notifyBdflSubmission } from "@/lib/notifications/discord";
import { normalizeTechTag } from "@/config/tech-stack";

interface UpdateProjectActionResult {
  success: boolean;
  slug?: string;
  moderationStatus?: ModerationStatus;
  isApproved?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

interface ExistingProject {
  id: string;
  owner_id: string;
  slug: string;
  thumbnail_url: string;
  is_approved: boolean;
  profiles: { username: string } | null;
}

function getOwnedThumbnailPath(
  thumbnailUrl: string,
  userId: string
): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;

  try {
    const thumbnail = new URL(thumbnailUrl);
    const expectedOrigin = new URL(supabaseUrl).origin;
    const bucketPath = "/storage/v1/object/public/project-thumbnails/";

    if (thumbnail.origin !== expectedOrigin || !thumbnail.pathname.includes(bucketPath)) {
      return null;
    }

    const objectPath = thumbnail.pathname
      .slice(thumbnail.pathname.indexOf(bucketPath) + bucketPath.length)
      .split("/")
      .map((segment) => decodeURIComponent(segment))
      .join("/");

    if (objectPath.split("/")[0] !== userId) return null;
    return objectPath;
  } catch {
    return null;
  }
}

async function revalidateProjectPaths(
  slug: string,
  username: string | null
): Promise<void> {
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath(`/p/${slug}`);
  revalidatePath(`/p/${slug}/edit`);
  revalidatePath("/submit");
  revalidatePath("/admin");
  revalidatePath("/admin/queue");
  revalidatePath("/admin/projects");
  if (username) revalidatePath(`/@${username}`);
}

export async function updateProjectAction(
  projectId: string,
  payload: ProjectSubmissionInput
): Promise<UpdateProjectActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please sign in again." };
  }

  const parsed = projectSubmissionSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Please check the project details.",
      fieldErrors,
    };
  }

  const { data: existingData, error: fetchError } = await supabase
    .from("projects")
    .select(
      "id, owner_id, slug, thumbnail_url, is_approved, profiles:owner_id(username)"
    )
    .eq("id", projectId)
    .maybeSingle();

  if (fetchError) {
    console.error("[project-edit] failed to load project for update", fetchError);
    return { success: false, error: "Could not load this project for editing." };
  }
  if (!existingData) {
    return { success: false, error: "This project could not be found." };
  }

  const existing = existingData as unknown as ExistingProject;
  if (existing.owner_id !== user.id) {
    return { success: false, error: "You can only edit your own projects." };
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
  const { data: updated, error: updateError } = await supabase
    .from("projects")
    .update({
      title: data.title,
      tagline: data.tagline,
      description: data.description,
      thumbnail_url: data.thumbnail_url,
      repo_url: data.repo_url || null,
      live_url: data.live_url || null,
      university: data.university,
      category: data.category,
      tech_stack: normalizedTechStack,
      looking_for_contributors: data.looking_for_contributors,
      needed_roles: data.looking_for_contributors ? data.needed_roles : [],
      contact_channel: data.looking_for_contributors
        ? data.contact_channel || null
        : null,
    })
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .select("slug, moderation_status, is_approved")
    .single();

  if (updateError || !updated) {
    return {
      success: false,
      error: updateError?.message || "Failed to save project changes.",
    };
  }

  if (existing.thumbnail_url !== data.thumbnail_url) {
    const oldThumbnailPath = getOwnedThumbnailPath(
      existing.thumbnail_url,
      user.id
    );
    if (oldThumbnailPath) {
      const { error: storageError } = await supabase.storage
        .from("project-thumbnails")
        .remove([oldThumbnailPath]);
      if (storageError) {
        console.error("[project-edit] failed to remove previous thumbnail", storageError);
      }
    }
  }

  const username = existing.profiles?.username ?? null;
  await revalidateProjectPaths(updated.slug, username);

  if (updated.moderation_status === "pending") {
    await notifyBdflSubmission({
      event: "resubmitted",
      title: data.title,
      slug: updated.slug,
      tagline: data.tagline,
      university: data.university,
      category: data.category,
      username: username || "builder",
      repoUrl: data.repo_url || null,
      lookingForContributors: data.looking_for_contributors,
    });
  }

  return {
    success: true,
    slug: updated.slug,
    moderationStatus: updated.moderation_status as ModerationStatus,
    isApproved: updated.is_approved,
  };
}

export async function withdrawProjectAction(
  projectId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Your session expired. Please sign in again." };
  }

  const { data: existingData, error: fetchError } = await supabase
    .from("projects")
    .select(
      "id, owner_id, slug, thumbnail_url, is_approved, profiles:owner_id(username)"
    )
    .eq("id", projectId)
    .maybeSingle();

  if (fetchError) {
    console.error("[project-edit] failed to load project for withdrawal", fetchError);
    return { success: false, error: "Could not load this submission." };
  }
  if (!existingData) {
    return { success: false, error: "This project could not be found." };
  }

  const existing = existingData as unknown as ExistingProject;
  if (existing.owner_id !== user.id) {
    return { success: false, error: "You can only withdraw your own projects." };
  }
  if (existing.is_approved) {
    return {
      success: false,
      error: "Approved archive projects cannot be withdrawn. Contact a maintainer.",
    };
  }

  const { data: deleted, error: deleteError } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("owner_id", user.id)
    .eq("is_approved", false)
    .select("id")
    .maybeSingle();

  if (deleteError || !deleted) {
    return {
      success: false,
      error: deleteError?.message || "The submission could not be withdrawn.",
    };
  }

  const oldThumbnailPath = getOwnedThumbnailPath(
    existing.thumbnail_url,
    user.id
  );
  if (oldThumbnailPath) {
    const { error: storageError } = await supabase.storage
      .from("project-thumbnails")
      .remove([oldThumbnailPath]);
    if (storageError) {
      console.error("[project-edit] failed to remove withdrawn thumbnail", storageError);
    }
  }

  await revalidateProjectPaths(existing.slug, existing.profiles?.username ?? null);
  return { success: true };
}
