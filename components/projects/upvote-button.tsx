"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronUp, Loader2 } from "lucide-react";
import { toggleUpvoteAction } from "@/app/p/[slug]/actions";
import { cn } from "@/lib/utils";

interface UpvoteButtonProps {
  projectId: string;
  slug: string;
  initialCount: number;
  initialUpvoted: boolean;
  isApproved: boolean;
  isAuthenticated: boolean;
  fullWidth?: boolean;
}

export function UpvoteButton({
  projectId,
  slug,
  initialCount,
  initialUpvoted,
  isApproved,
  isAuthenticated,
  fullWidth = false,
}: UpvoteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [upvoted, setUpvoted] = useState(initialUpvoted);
  const [count, setCount] = useState(initialCount);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleClick() {
    setErrorMsg(null);

    if (!isApproved) return;

    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/p/${slug}`)}`);
      return;
    }

    // Optimistic update
    const prevUpvoted = upvoted;
    const prevCount = count;
    setUpvoted(!prevUpvoted);
    setCount(Math.max(0, prevCount + (prevUpvoted ? -1 : 1)));

    startTransition(async () => {
      try {
        const result = await toggleUpvoteAction(projectId, slug);

        if (!result.success) {
          setUpvoted(prevUpvoted);
          setCount(prevCount);

          if (result.requiresAuth) {
            router.push(`/login?next=${encodeURIComponent(`/p/${slug}`)}`);
            return;
          }

          setErrorMsg(result.error || "Unable to update upvote.");
          return;
        }

        if (typeof result.upvoted === "boolean") setUpvoted(result.upvoted);
        if (typeof result.upvoteCount === "number") setCount(result.upvoteCount);
      } catch {
        setUpvoted(prevUpvoted);
        setCount(prevCount);
        setErrorMsg("Unable to update upvote. Please try again.");
      }
    });
  }

  return (
    <div className={cn(fullWidth ? "w-full" : "inline-flex flex-col")}>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending || !isApproved}
        title={
          !isApproved
            ? "Upvotes unlock after approval"
            : upvoted
              ? "Remove upvote"
              : "Upvote this build"
        }
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          fullWidth && "w-full",
          upvoted
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-accent"
        )}
      >
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin"/>
        ) : (
          <ChevronUp className="size-4"/>
        )}
        <span>{upvoted ? "Upvoted" : "Upvote"}</span>
        <span
          className={cn(
            "ml-1 rounded-sm px-1.5 py-0.5 font-mono text-[11px]",
            upvoted
              ? "bg-primary-foreground/15 text-primary-foreground"
              : "border border-border bg-background text-muted-foreground"
          )}
        >
          {count}
        </span>
      </button>

      {errorMsg && (
        <p className="mt-1.5 text-[11px] text-red-400">{errorMsg}</p>
      )}
    </div>
  );
}