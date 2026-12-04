import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import { SubmitProjectForm } from "@/components/submit/submit-project-form";
import { getCurrentSession } from "@/lib/supabase/queries";
import { createClient } from "@/lib/supabase/server";
import type { ModerationStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Submit a Project",
  description:
    "Publish your open-source project to Project Lyceum and connect with Sri Lankan student builders.",
};

interface OwnSubmission {
  id: string;
  slug: string;
  title: string;
  moderation_status: ModerationStatus;
  rejection_reason: string | null;
  created_at: string;
}

export default async function SubmitPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login?next=/submit");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Extract GitHub username if available (either from OAuth metadata or profile)
  let githubUsername =
    (user?.user_metadata?.user_name as string | undefined) || null;

  if (!githubUsername && session.profile?.github_url) {
    const match = session.profile.github_url.match(/github\.com\/([^/?#]+)/i);
    if (match?.[1]) {
      githubUsername = match[1];
    }
  }

  // Fetch user's recent submissions so they can track approval status
  const { data: ownSubmissions } = await supabase
    .from("projects")
    .select("id, slug, title, moderation_status, rejection_reason, created_at")
    .eq("owner_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(5);

  const recentList = (ownSubmissions as OwnSubmission[] | null) ?? [];

  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Top Breadcrumb & Header */}
        <div className="mb-8 border-b border-border pb-6">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Archive</span>
          </Link>

          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            Builder Submission
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium tracking-[0.04em] text-foreground sm:text-4xl">
            Ship to the Archive
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Import your public GitHub repository in one click or enter your
            project details manually. Start before you’re ready.
          </p>
        </div>

        {/* User's Recent Submissions Status Strip */}
        {recentList.length > 0 && (
          <div className="mb-8 rounded-md border border-border bg-card p-4">
            <p className="mb-3 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
              Your Recent Submissions
            </p>
            <div className="divide-y divide-border">
              {recentList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/p/${item.slug}`}
                      className="font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {item.title}
                    </Link>
                    {item.moderation_status === "rejected" &&
                      item.rejection_reason && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Note: {item.rejection_reason}
                        </p>
                      )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/p/${item.slug}/edit`}
                      className="inline-flex h-7 items-center rounded-md border border-border bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      Edit
                    </Link>
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                      {item.moderation_status === "approved" && (
                        <>
                          <CheckCircle2 className="size-3 text-primary" />
                          <span className="text-foreground">Live</span>
                        </>
                      )}
                      {item.moderation_status === "pending" && (
                        <>
                          <Clock className="size-3 text-muted-foreground" />
                          <span>Pending Review</span>
                        </>
                      )}
                      {item.moderation_status === "rejected" && (
                        <>
                          <XCircle className="size-3 text-red-400" />
                          <span className="text-red-400">Needs Revision</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <SubmitProjectForm
          userId={session.userId}
          username={session.profile?.username || "builder"}
          defaultUniversity={session.profile?.university || "independent"}
          githubUsername={githubUsername}
        />
      </div>
    </div>
  );
}