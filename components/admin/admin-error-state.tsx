import Link from "next/link";
import { AlertTriangle } from "lucide-react";

interface AdminErrorStateProps {
  title?: string;
  message?: string;
  href: string;
}

export function AdminErrorState({
  title = "Unable to load admin data",
  message = "The database request failed. Retry the page, or contact the maintainer if the problem persists.",
  href,
}: AdminErrorStateProps) {
  return (
    <div className="rounded-md border border-border bg-card p-6 sm:p-8">
      <AlertTriangle className="size-5 text-muted-foreground" />
      <h2 className="mt-4 font-serif text-lg font-medium text-foreground">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <Link
        href={href}
        className="mt-5 inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        Retry
      </Link>
    </div>
  );
}
