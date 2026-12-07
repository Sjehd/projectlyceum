"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyInviteButtonProps {
  inviteUrl: string;
}

export function CopyInviteButton({ inviteUrl }: CopyInviteButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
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
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 font-mono text-xs text-foreground transition-colors hover:border-foreground/35 hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-primary" />
          <span>Copied Invite</span>
        </>
      ) : (
        <>
          <Copy className="size-3.5 text-muted-foreground" />
          <span>discord.gg/BEGcVVduXz</span>
        </>
      )}
    </button>
  );
}