"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LyceumLogo } from "@/components/brand/lyceum-logo";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Project Lyceum] application error", error);
  }, [error]);

  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-7xl items-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-md border border-border bg-card px-6 py-12 text-center sm:px-10">
          <div className="flex justify-center">
            <LyceumLogo size={40} />
          </div>
          <p className="mt-6 font-mono text-[11px] tracking-[0.18em] text-muted-foreground">
            500 · APPLICATION ERROR
          </p>
          <h1 className="mx-auto mt-3 max-w-2xl font-serif text-3xl font-medium tracking-[0.04em] text-foreground sm:text-5xl">
            Something interrupted the Lyceum.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
            We could not complete this request. Please try again or return home.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Try Again
            </button>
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
