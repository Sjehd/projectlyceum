import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { QueueManager } from "@/components/admin/queue-manager";
import type { ProjectWithAuthor } from "@/types/database";

export const metadata: Metadata = {
  title: "Moderation Queue",
};

export default async function AdminQueuePage() {
  await requireStaff("/admin/queue");
  const supabase = await createClient();

  const { data } = await supabase
    .from("projects")
    .select(
      `
      *,
      profiles:owner_id (
        username,
        full_name,
        avatar_url,
        university
      )
    `
    )
    .eq("moderation_status", "pending")
    .order("created_at", { ascending: true })
    .limit(50);

  const pendingProjects =
    (data as unknown as ProjectWithAuthor[] | null) ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            FIFO Review Pipeline
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-[0.05em] uppercase text-foreground sm:text-3xl">
            Moderation Queue
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Verify source repositories, confirm visual quality, and approve
            authentic Sri Lankan student builds into the public Archive.
          </p>
        </div>

        <span className="inline-flex h-8 shrink-0 items-center rounded-sm border border-border bg-card px-3 font-mono text-xs text-foreground">
          {pendingProjects.length} Pending
        </span>
      </header>

      <QueueManager initialProjects={pendingProjects} />
    </div>
  );
}