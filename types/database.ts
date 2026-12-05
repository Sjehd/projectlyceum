export type UserRole = "builder" | "moderator" | "admin";
export type ModerationStatus = "pending" | "approved" | "rejected";

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  university: string;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  slug: string;
  owner_id: string;
  title: string;
  tagline: string;
  description: string;
  thumbnail_url: string;
  repo_url: string | null;
  live_url: string | null;
  university: string;
  category: string;
  tech_stack: string[];
  github_stars: number;
  license: string | null;
  looking_for_contributors: boolean;
  needed_roles: string[];
  contact_channel: string | null;
  is_approved: boolean;
  moderation_status: ModerationStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  is_featured: boolean;
  upvote_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithAuthor extends Project {
  profiles: Pick<
    Profile,
    "username" | "full_name" | "avatar_url" | "university"
  > | null;
}

export interface ProjectCardItem {
  id: string;
  slug: string;
  owner_id: string;
  title: string;
  tagline: string;
  thumbnail_url: string;
  repo_url: string | null;
  live_url: string | null;
  university: string;
  category: string;
  tech_stack: string[];
  github_stars: number;
  license: string | null;
  looking_for_contributors: boolean;
  needed_roles: string[];
  is_approved: boolean;
  moderation_status: ModerationStatus;
  rejection_reason: string | null;
  is_featured: boolean;
  upvote_count: number;
  created_at: string;
  profiles: Pick<
    Profile,
    "username" | "full_name" | "avatar_url" | "university"
  > | null;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string | null;
  actor_role: "admin" | "moderator";
  action: string;
  target_type: "project" | "profile" | "system";
  target_id: string;
  target_label: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminAuditLogWithActor extends AdminAuditLog {
  profiles: Pick<Profile, "username" | "full_name" | "avatar_url"> | null;
}