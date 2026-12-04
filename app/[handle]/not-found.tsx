import Link from "next/link";
import { ArrowLeft, UserX } from "lucide-react";

export default function ProfileNotFound() {
  return (
    <div className="lyceum-marble-sheen flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-16">
      <div className="mx-auto flex w-full max-w-7xl justify-center">
        <div className="w-full max-w-md rounded-md border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-md border border-border bg-background">
            <UserX className="size-5 text-muted-foreground" />
          </div>

          <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
            404 · Builder Not Found
          </p>

          <h1 className="mt-2 font-serif text-2xl font-medium tracking-[0.04em] text-foreground">
            Handle Unclaimed
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            We couldn&apos;t find a builder with that handle on Project Lyceum.
            Check the spelling or browse verified makers in the Archive.
          </p>

          <div className="mt-6">
            <Link
              href="/archive"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <ArrowLeft className="size-4" />
              <span>Explore The Archive</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}