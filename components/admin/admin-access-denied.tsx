import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

interface AdminAccessDeniedProps {
  title?: string;
  description?: string;
}

export function AdminAccessDenied({
  title = "BDFL Admin Clearance Required",
  description = "This control plane section is restricted exclusively to the Project Lyceum BDFL Administrator. Moderators can manage project approvals and archive curation.",
}: AdminAccessDeniedProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-border bg-card px-6 py-20 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
        <Lock className="size-5 text-muted-foreground" />
      </div>

      <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
        403 · Restricted Access
      </p>

      <h1 className="mt-2 font-serif text-xl font-medium tracking-[0.05em] uppercase text-foreground">
        {title}
      </h1>

      <p className="mt-2.5 max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>

      <div className="mt-6">
        <Link
          href="/admin"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
        >
          <ArrowLeft className="size-3.5" />
          <span>Return to Overview</span>
        </Link>
      </div>
    </div>
  );
}