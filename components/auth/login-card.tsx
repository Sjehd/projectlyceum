"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { GithubIcon, GoogleIcon } from "@/components/icons/social-icons";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { createClient } from "@/lib/supabase/client";

interface LoginCardProps {
  nextPath: string;
  authError: string | null;
}

export function LoginCard({ nextPath, authError }: LoginCardProps) {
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
        options: { redirectTo },
      });

      if (error) {
        setErrorMessage(error.message);
        setLoadingProvider(null);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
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
        <div
          role="alert"
          className="mb-5 rounded-md border border-destructive/60 bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground"
        >
          {errorMessage}
        </div>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => handleOAuth("github")}
          disabled={loadingProvider !== null}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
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
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
        >
          {loadingProvider === "google" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleIcon className="size-4" />
          )}
          <span>Continue with Google</span>
        </button>
      </div>

      <p className="mt-6 text-center font-mono text-[11px] text-muted-foreground">
        GitHub is recommended for automatic repo verification.
      </p>

      <div className="mt-6 border-t border-border pt-5 text-center">
        <Link
          href="/archive"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Archive</span>
        </Link>
      </div>
    </div>
  );
}
