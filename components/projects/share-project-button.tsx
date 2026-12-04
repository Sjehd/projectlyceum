"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface ShareProjectButtonProps {
  title: string;
  tagline: string;
  shareUrl: string;
}

export function ShareProjectButton({
  title,
  tagline,
  shareUrl,
}: ShareProjectButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard API is unavailable
    }
  }

  const encodedUrl = encodeURIComponent(shareUrl);
  const tweetText = encodeURIComponent(
    `${title} — ${tagline}\n\nDiscovered on Project Lyceum:`
  );

  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
  const xShareUrl = `https://twitter.com/intent/tweet?text=${tweetText}&url=${encodedUrl}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-primary" />
            <span className="text-foreground">Copied</span>
          </>
        ) : (
          <>
            <Link2 className="size-3.5" />
            <span>Copy Link</span>
          </>
        )}
      </button>

      <a
        href={linkedInUrl}
        target="_blank"
        rel="noreferrer noopener"
        title="Share on LinkedIn"
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
      >
        <Share2 className="size-3.5" />
        <span>LinkedIn</span>
      </a>

      <a
        href={xShareUrl}
        target="_blank"
        rel="noreferrer noopener"
        title="Share on X"
        className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-3 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
      >
        𝕏
      </a>
    </div>
  );
}