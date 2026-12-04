"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

interface ShareProfileButtonProps {
  profileUrl: string;
}

export function ShareProfileButton({ profileUrl }: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-primary" />
          <span className="text-foreground">Copied</span>
        </>
      ) : (
        <>
          <Link2 className="size-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}