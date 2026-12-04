"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ToggleUpvoteResult {
  success: boolean;
  requiresAuth?: boolean;
  upvoted?: boolean;
  upvoteCount?: number;
  error?: string;
}

export async function toggleUpvoteAction(
  projectId: string,
  slug: string
): Promise<ToggleUpvoteResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      requiresAuth: true,
      error: "Sign in to upvote projects.",
    };
  }

  // Verify target project exists and is publicly approved (matches RLS policy)
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, is_approved, upvote_count")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return {
      success: false,
      error: "Project not found.",
    };
  }

  if (!project.is_approved) {
    return {
      success: false,
      error: "Upvotes unlock once this build is approved.",
    };
  }

  // Check if user already upvoted
  const { data: existingVote } = await supabase
    .from("project_upvotes")
    .select("project_id")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();

  let nowUpvoted = false;

  if (existingVote) {
    const { error: deleteError } = await supabase
      .from("project_upvotes")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", user.id);

    if (deleteError) {
      return {
        success: false,
        error: "Could not remove upvote. Please try again.",
      };
    }
    nowUpvoted = false;
  } else {
    const { error: insertError } = await supabase
      .from("project_upvotes")
      .insert({
        project_id: projectId,
        user_id: user.id,
      });

    if (insertError) {
      return {
        success: false,
        error: "Could not register upvote. Please try again.",
      };
    }
    nowUpvoted = true;
  }

  // Read authoritative count updated by DB trigger
  const { data: updatedProject } = await supabase
    .from("projects")
    .select("upvote_count")
    .eq("id", projectId)
    .maybeSingle();

  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath(`/p/${slug}`);

  return {
    success: true,
    upvoted: nowUpvoted,
    upvoteCount:
      updatedProject?.upvote_count ??
      Math.max(0, project.upvote_count + (nowUpvoted ? 1 : -1)),
  };
}