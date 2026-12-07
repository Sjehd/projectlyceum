"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

interface MarkdownCodeBlockProps {
  code: string;
  language?: string;
}

export function MarkdownCodeBlock({ code, language }: MarkdownCodeBlockProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "unavailable">("idle");
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (resetTimeout.current) clearTimeout(resetTimeout.current);
    };
  }, []);

  async function handleCopy() {
    if (resetTimeout.current) clearTimeout(resetTimeout.current);

    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(code);
      if (!isMounted.current) return;
      setStatus("copied");
    } catch {
      if (!isMounted.current) return;
      // Keep the code selectable when clipboard access is unavailable.
      setStatus("unavailable");
    }

    if (!isMounted.current) return;
    resetTimeout.current = setTimeout(() => {
      resetTimeout.current = null;
      setStatus("idle");
    }, 2000);
  }

  const label =
    status === "copied"
      ? "Code copied"
      : status === "unavailable"
        ? "Copy unavailable"
        : "Copy code";

  return (
    <div className="my-5 min-w-0 max-w-full overflow-hidden rounded-md border border-border bg-background">
      <div className="flex min-h-9 items-center justify-between gap-3 border-b border-border bg-card px-3 py-1.5">
        {language ? (
          <span className="min-w-0 truncate font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
            {language}
          </span>
        ) : (
          <span aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={label}
          className="inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-border bg-background px-2 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {status === "copied" ? (
            <>
              <Check className="size-3.5" aria-hidden="true" />
              <span aria-live="polite">Copied</span>
            </>
          ) : status === "unavailable" ? (
            <>
              <Copy className="size-3.5" aria-hidden="true" />
              <span aria-live="polite">Unavailable</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        tabIndex={0}
        aria-label={language ? `${language} code` : "Code block"}
        className="m-0 max-w-full overflow-x-auto p-4 font-mono text-xs leading-relaxed text-foreground/90"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
