"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/validations/profile";

export interface UpdateProfileResult {
  success: boolean;
  username?: string;
  usernameChanged?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const RESERVED_USERNAMES = new Set([
  "admin",
  "archive",
  "api",
  "auth",
  "login",
  "logout",
  "submit",
  "settings",
  "profile",
  "projects",
  "lyceum",
  "projectlyceum",
  "support",
  "help",
  "about",
]);

export async function updateProfileAction(
  payload: ProfileUpdateInput
): Promise<UpdateProfileResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session expired. Please sign in again.",
    };
  }

  const parsed = profileUpdateSchema.safeParse(payload);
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

  // Fetch current profile to compare username
  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const previousUsername = currentProfile?.username ?? "";
  const usernameChanged = previousUsername !== data.username;

  if (usernameChanged) {
    if (RESERVED_USERNAMES.has(data.username)) {
      return {
        success: false,
        error: "That username is reserved. Please choose another.",
        fieldErrors: {
          username: "This username is reserved by Project Lyceum.",
        },
      };
    }

    const { data: taken } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .neq("id", user.id)
      .maybeSingle();

    if (taken) {
      return {
        success: false,
        error: "That username is already taken.",
        fieldErrors: {
          username: "This handle is already claimed by another builder.",
        },
      };
    }
  }

  // DB trigger trg_guard_profile_columns prevents role tampering automatically
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      username: data.username,
      full_name: data.full_name,
      bio: data.bio || null,
      university: data.university,
      github_url: data.github_url || null,
      linkedin_url: data.linkedin_url || null,
      website_url: data.website_url || null,
    })
    .eq("id", user.id);

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        success: false,
        error: "That username is already taken.",
        fieldErrors: {
          username: "This handle is already claimed by another builder.",
        },
      };
    }

    return {
      success: false,
      error: updateError.message || "Failed to update profile.",
    };
  }

  revalidatePath("/");
  revalidatePath("/archive");
  if (previousUsername) {
    revalidatePath(`/@${previousUsername}`);
  }
  revalidatePath(`/@${data.username}`);

  return {
    success: true,
    username: data.username,
    usernameChanged,
  };
}