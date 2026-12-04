"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";

interface ContactChannelBoxProps {
  channel: string;
}

export function ContactChannelBox({ channel }: ContactChannelBoxProps) {
  const [copied, setCopied] = useState(false);
  const trimmed = channel.trim();

  const isUrl = /^https?:\/\//i.test(trimmed);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Silent fail
    }
  }

  if (isUrl) {
    return (
      <a
        href={trimmed}
        target="_blank"
        rel="noreferrer noopener"
        className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-xs text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
      >
        <span className="truncate font-mono text-[11px]">{trimmed}</span>
        <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground"/>
      </a>
    );
  }

  if (isEmail) {
    return (
      <a
        href={`mailto:${trimmed}`}
        className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-xs text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
      >
        <span className="truncate font-mono text-[11px]">{trimmed}</span>
        <Mail className="size-3.5 shrink-0 text-muted-foreground"/>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Click to copy contact channel"
      className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-left text-xs text-foreground transition-colors hover:border-foreground/35 hover:bg-accent"
    >
      <span className="truncate font-mono text-[11px]">{trimmed}</span>
      {copied ? (
        <Check className="size-3.5 shrink-0 text-primary"/>
      ) : (
        <Copy className="size-3.5 shrink-0 text-muted-foreground"/>
      )}
    </button>
  );
}