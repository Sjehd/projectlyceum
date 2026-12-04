import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { QueueManager } from "@/components/admin/queue-manager";
import { AdminErrorState } from "@/components/admin/admin-error-state";
import type { ProjectWithAuthor } from "@/types/database";

export const metadata: Metadata = {
  title: "Moderation Queue",
};

const PAGE_SIZE = 15;

export default async function AdminQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff("/admin/queue");
  const rawParams = await searchParams;
  const rawPage = Array.isArray(rawParams.page)
    ? rawParams.page[0]
    : rawParams.page;
  const parsedPage = Number.parseInt(rawPage ?? "", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const supabase = await createClient();

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data, count, error } = await supabase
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
    `,
      { count: "exact" }
    )
    .eq("moderation_status", "pending")
    .order("created_at", { ascending: true })
    .range(from, to);

  if (error) {
    console.error("[admin/queue] failed to load moderation queue", error);
    return <AdminErrorState href="/admin/queue" />;
  }

  const totalPending = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalPending / PAGE_SIZE));
  if (totalPending > 0 && page > totalPages) {
    redirect(totalPages > 1 ? `/admin/queue?page=${totalPages}` : "/admin/queue");
  }
  const currentPage = Math.min(page, totalPages);
  const pendingProjects = (data as unknown as ProjectWithAuthor[] | null) ?? [];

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
          {totalPending} Pending
        </span>
      </header>

      <QueueManager
        initialProjects={pendingProjects}
        currentPage={currentPage}
        totalPages={totalPages}
        totalPending={totalPending}
      />
    </div>
  );
}