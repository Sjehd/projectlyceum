import Link from "next/link";
import { LyceumLogo } from "@/components/brand/lyceum-logo";

export default function NotFound() {
  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-7xl items-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-md border border-border bg-card px-6 py-12 text-center sm:px-10">
          <div className="flex justify-center">
            <LyceumLogo size={40} />
          </div>
          <p className="mt-6 font-mono text-[11px] tracking-[0.18em] text-muted-foreground">
            404 · PAGE NOT FOUND
          </p>
          <h1 className="mx-auto mt-3 max-w-2xl font-serif text-3xl font-medium tracking-[0.04em] text-foreground sm:text-5xl">
            This path is not in the archive.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
            The page may have moved or the link may be incomplete.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/archive"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Browse Archive
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-5 text-sm text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
