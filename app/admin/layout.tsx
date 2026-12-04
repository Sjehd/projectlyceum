import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { AdminShell, type AdminNavCounts } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Control Center",
    template: "%s | Lyceum Control",
  },
  robots: {
    index: false,
    follow: false,
  },
};

async function fetchNavCounts(): Promise<AdminNavCounts> {
  const supabase = await createClient();

  const [pendingRes, approvedRes, rejectedRes, buildersRes] = await Promise.all([
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("moderation_status", "pending"),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", true),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("moderation_status", "rejected"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);

  return {
    pendingProjects: pendingRes.count ?? 0,
    approvedProjects: approvedRes.count ?? 0,
    rejectedProjects: rejectedRes.count ?? 0,
    totalBuilders: buildersRes.count ?? 0,
  };
}

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Strict Server-Side RBAC Guard (Blocks unauthenticated & non-staff users)
  const staff = await requireStaff("/admin");
  const counts = await fetchNavCounts();

  return (
    <AdminShell
      role={staff.role}
      username={staff.profile.username}
      fullName={staff.profile.full_name}
      counts={counts}
    >
      {children}
    </AdminShell>
  );
}