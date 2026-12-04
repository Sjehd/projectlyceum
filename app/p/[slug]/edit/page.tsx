import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditProjectForm } from "@/components/projects/edit-project-form";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSession } from "@/lib/supabase/queries";
import type { Project } from "@/types/database";

export const metadata: Metadata = {
  title: "Edit Project",
  robots: { index: false, follow: false },
};

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();

  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/p/${slug}/edit`)}`);
  }

  const supabase = await createClient();
  const { data: projectData, error } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("[project-edit] failed to load project page", error);
    throw new Error("Could not load this project for editing.");
  }
  if (!projectData) {
    notFound();
  }

  const project = projectData as Project;
  if (project.owner_id !== session.userId) {
    notFound();
  }

  const username = session.profile?.username || "builder";

  return (
    <div className="lyceum-marble-sheen min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 border-b border-border pb-5">
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/archive"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Archive
            </Link>
            <span className="text-border">/</span>
            <Link
              href={`/p/${project.slug}`}
              className="max-w-[18rem] truncate transition-colors hover:text-foreground"
            >
              {project.title}
            </Link>
            <span className="text-border">/</span>
            <span className="font-mono text-foreground">Edit</span>
          </div>
          <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
            Builder Controls
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium tracking-[0.04em] text-foreground sm:text-4xl">
            Edit Your Build
          </h1>
        </div>

        <EditProjectForm
          project={project}
          userId={session.userId}
          username={username}
        />
      </div>
    </div>
  );
}
