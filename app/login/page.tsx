"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { createClient } from "@/lib/supabase/client";

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://w3.org"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}


function LoginCard() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const authError = searchParams.get("error");

  const [loadingProvider, setLoadingProvider] = useState<
    "github" | "google" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    authError ? "Authentication failed. Please try signing in again." : null
  );

  async function handleOAuth(provider: "github" | "google") {
    setErrorMessage(null);
    setLoadingProvider(provider);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setLoadingProvider(null);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to connect to authentication service."
      );
      setLoadingProvider(null);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-md border border-border bg-card p-8">
      <div className="mb-8 flex flex-col items-center text-center">
        <LyceumLogo size={36} className="mb-4" />
        <h1 className="font-serif text-xl font-medium tracking-[0.12em] uppercase text-foreground">
          Enter the Lyceum
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Sign in to submit your projects, recruit contributors, and upvote
          fellow Sri Lankan builders.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-5 rounded-md border border-destructive/60 bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground">
          {errorMessage}
        </div>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => handleOAuth("github")}
          disabled={loadingProvider !== null}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loadingProvider === "github" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GithubIcon className="size-4" />
          )}
          <span>Continue with GitHub</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuth("google")}
          disabled={loadingProvider !== null}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent disabled:opacity-50"
        >
          {loadingProvider === "google" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.34-5.27 4.34-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.15 14.68 3.2 12.17 3.2 7.1 3.2 3 7.3 3 12.55s4.1 9.35 9.17 9.35c5.29 0 8.8-3.72 8.8-8.95 0-.6-.06-1.22-.16-1.85z"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </button>
      </div>

      <p className="mt-6 text-center font-mono text-[11px] text-muted-foreground">
        GitHub is recommended for automatic repo verification.
      </p>

      <div className="mt-6 border-t border-border pt-5 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Archive</span>
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="lyceum-marble-sheen flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Suspense
        fallback={
          <div className="h-72 w-full max-w-sm rounded-md border border-border bg-card" />
        }
      >
        <LoginCard />
      </Suspense>
    </div>
  );
}