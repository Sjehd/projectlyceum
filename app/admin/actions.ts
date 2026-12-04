"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getVerifiedAdminSession,
  getVerifiedStaffSession,
  logAdminAction,
} from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

export interface AdminActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

const uuidSchema = z.string().uuid("Invalid record ID.");

const rejectSchema = z.object({
  projectId: z.string().uuid("Invalid project ID."),
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear rejection reason (at least 5 characters).")
    .max(500, "Rejection reason cannot exceed 500 characters."),
});

const roleUpdateSchema = z.object({
  targetUserId: z.string().uuid("Invalid user ID."),
  newRole: z.enum(["builder", "moderator"]),
});

function extractThumbnailStoragePath(thumbnailUrl: string): string | null {
  const marker = "/storage/v1/object/public/project-thumbnails/";
  const idx = thumbnailUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = thumbnailUrl.slice(idx + marker.length).split("?")[0];
  if (!rawPath) return null;

  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

function revalidateModerationPaths(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/admin");
  revalidatePath("/admin/queue");
  revalidatePath("/admin/projects");
  revalidatePath("/admin/audit");
  if (slug) {
    revalidatePath(`/p/${slug}`);
  }
}

/**
 * STAFF (Admin + Moderator): Approve a pending or rejected build
 */
export async function approveProjectAction(
  projectId: string
): Promise<AdminActionResult> {
  const staff = await getVerifiedStaffSession();
  if (!staff) {
    return { success: false, error: "Unauthorized. Staff clearance required." };
  }

  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid project ID." };
  }

  const supabase = await createClient();

  const { data: target, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, title, moderation_status")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError || !target) {
    return { success: false, error: "Project not found." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({
      is_approved: true,
      moderation_status: "approved",
      rejection_reason: null,
      reviewed_by: staff.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", target.id);

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Failed to approve project.",
    };
  }

  await logAdminAction({
    actorId: staff.userId,
    actorRole: staff.role,
    action: "project_approved",
    targetType: "project",
    targetId: target.id,
    targetLabel: target.title,
    metadata: {
      slug: target.slug,
      previous_status: target.moderation_status,
    },
  });

  revalidateModerationPaths(target.slug);

  return {
    success: true,
    message: `"${target.title}" is now live in the public Archive.`,
  };
}

/**
 * STAFF (Admin + Moderator): Reject a build with mandatory constructive feedback
 */
export async function rejectProjectAction(
  projectId: string,
  reason: string
): Promise<AdminActionResult> {
  const staff = await getVerifiedStaffSession();
  if (!staff) {
    return { success: false, error: "Unauthorized. Staff clearance required." };
  }

  const parsed = rejectSchema.safeParse({ projectId, reason });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid rejection input.",
    };
  }

  const supabase = await createClient();

  const { data: target, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, title, moderation_status")
    .eq("id", parsed.data.projectId)
    .maybeSingle();

  if (fetchError || !target) {
    return { success: false, error: "Project not found." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({
      is_approved: false,
      is_featured: false,
      moderation_status: "rejected",
      rejection_reason: parsed.data.reason,
      reviewed_by: staff.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", target.id);

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Failed to reject project.",
    };
  }

  await logAdminAction({
    actorId: staff.userId,
    actorRole: staff.role,
    action: "project_rejected",
    targetType: "project",
    targetId: target.id,
    targetLabel: target.title,
    metadata: {
      slug: target.slug,
      previous_status: target.moderation_status,
      reason: parsed.data.reason,
    },
  });

  revalidateModerationPaths(target.slug);

  return {
    success: true,
    message: `"${target.title}" marked as needing revision.`,
  };
}

/**
 * STAFF (Admin + Moderator): Move an approved/rejected build back to pending queue
 */
export async function moveProjectToPendingAction(
  projectId: string
): Promise<AdminActionResult> {
  const staff = await getVerifiedStaffSession();
  if (!staff) {
    return { success: false, error: "Unauthorized. Staff clearance required." };
  }

  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid project ID." };
  }

  const supabase = await createClient();

  const { data: target, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, title, moderation_status")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError || !target) {
    return { success: false, error: "Project not found." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({
      is_approved: false,
      is_featured: false,
      moderation_status: "pending",
      rejection_reason: null,
      reviewed_by: staff.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", target.id);

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Failed to unpublish project.",
    };
  }

  await logAdminAction({
    actorId: staff.userId,
    actorRole: staff.role,
    action: "project_unpublished",
    targetType: "project",
    targetId: target.id,
    targetLabel: target.title,
    metadata: {
      slug: target.slug,
      previous_status: target.moderation_status,
    },
  });

  revalidateModerationPaths(target.slug);

  return {
    success: true,
    message: `"${target.title}" moved back to the pending queue.`,
  };
}

/**
 * STAFF (Admin + Moderator): Feature or Unfeature an approved build
 */
export async function toggleFeatureProjectAction(
  projectId: string,
  nextFeatured: boolean
): Promise<AdminActionResult> {
  const staff = await getVerifiedStaffSession();
  if (!staff) {
    return { success: false, error: "Unauthorized. Staff clearance required." };
  }

  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid project ID." };
  }

  const supabase = await createClient();

  const { data: target, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, title, is_approved, is_featured")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError || !target) {
    return { success: false, error: "Project not found." };
  }

  if (nextFeatured && !target.is_approved) {
    return {
      success: false,
      error: "Only approved live projects can be featured.",
    };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({
      is_featured: nextFeatured,
    })
    .eq("id", target.id);

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Failed to update featured status.",
    };
  }

  await logAdminAction({
    actorId: staff.userId,
    actorRole: staff.role,
    action: nextFeatured ? "project_featured" : "project_unfeatured",
    targetType: "project",
    targetId: target.id,
    targetLabel: target.title,
    metadata: { slug: target.slug },
  });

  revalidateModerationPaths(target.slug);

  return {
    success: true,
    message: nextFeatured
      ? `"${target.title}" is now featured.`
      : `"${target.title}" removed from featured.`,
  };
}

/**
 * BDFL ADMIN ONLY: Permanently delete a build + clean up its Supabase Storage thumbnail
 */
export async function deleteProjectPermanentlyAction(
  projectId: string
): Promise<AdminActionResult> {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    return {
      success: false,
      error: "Forbidden. Only the BDFL Administrator can permanently delete builds.",
    };
  }

  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return { success: false, error: "Invalid project ID." };
  }

  const supabase = await createClient();

  const { data: target, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, title, owner_id, thumbnail_url")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (fetchError || !target) {
    return { success: false, error: "Project not found." };
  }

  const { error: deleteError } = await supabase
    .from("projects")
    .delete()
    .eq("id", target.id);

  if (deleteError) {
    return {
      success: false,
      error: deleteError.message || "Failed to delete project.",
    };
  }

  // Clean up hosted WebP thumbnail so storage stays lean on free tier
  const storagePath = extractThumbnailStoragePath(target.thumbnail_url);
  if (storagePath) {
    await supabase.storage.from("project-thumbnails").remove([storagePath]);
  }

  await logAdminAction({
    actorId: admin.userId,
    actorRole: admin.role,
    action: "project_deleted",
    targetType: "project",
    targetId: target.id,
    targetLabel: target.title,
    metadata: {
      slug: target.slug,
      owner_id: target.owner_id,
      cleaned_thumbnail: Boolean(storagePath),
    },
  });

  revalidateModerationPaths(target.slug);

  return {
    success: true,
    message: `"${target.title}" was permanently deleted.`,
  };
}

/**
 * BDFL ADMIN ONLY: Promote a builder to Moderator or demote a Moderator to Builder
 */
export async function updateUserRoleAction(
  targetUserId: string,
  newRole: "builder" | "moderator"
): Promise<AdminActionResult> {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    return {
      success: false,
      error: "Forbidden. Only the BDFL Administrator can manage staff roles.",
    };
  }

  const parsed = roleUpdateSchema.safeParse({ targetUserId, newRole });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid role update request.",
    };
  }

  if (parsed.data.targetUserId === admin.userId) {
    return {
      success: false,
      error: "BDFL protection: You cannot modify your own administrator role here.",
    };
  }

  const supabase = await createClient();

  const { data: targetProfile, error: fetchError } = await supabase
    .from("profiles")
    .select("id, username, full_name, role")
    .eq("id", parsed.data.targetUserId)
    .maybeSingle();

  if (fetchError || !targetProfile) {
    return { success: false, error: "Builder profile not found." };
  }

  if (targetProfile.role === "admin") {
    return {
      success: false,
      error: "Cannot demote another BDFL Administrator via web UI. Use direct SQL.",
    };
  }

  if (targetProfile.role === parsed.data.newRole) {
    return {
      success: true,
      message: `@${targetProfile.username} already holds the ${parsed.data.newRole} role.`,
    };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ role: parsed.data.newRole })
    .eq("id", targetProfile.id);

  if (updateError) {
    return {
      success: false,
      error: updateError.message || "Failed to update builder role.",
    };
  }

  await logAdminAction({
    actorId: admin.userId,
    actorRole: admin.role,
    action:
      parsed.data.newRole === "moderator"
        ? "role_promoted_moderator"
        : "role_demoted_builder",
    targetType: "profile",
    targetId: targetProfile.id,
    targetLabel: `@${targetProfile.username}`,
    metadata: {
      previous_role: targetProfile.role,
      new_role: parsed.data.newRole,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/audit");
  revalidatePath(`/@${targetProfile.username}`);

  return {
    success: true,
    message:
      parsed.data.newRole === "moderator"
        ? `@${targetProfile.username} promoted to Community Moderator.`
        : `@${targetProfile.username} returned to standard Builder role.`,
  };
}