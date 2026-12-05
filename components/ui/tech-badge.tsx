"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Code2,
  Cpu,
  Database,
  Shield,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { getTechMeta } from "@/config/tech-stack";
import { cn } from "@/lib/utils";

interface TechBadgeProps {
  tech: string;
  clickable?: boolean;
  size?: "sm" | "md";
  count?: number;
  onRemove?: () => void;
  className?: string;
}

export function TechBadge({
  tech,
  clickable = false,
  size = "sm",
  count,
  onRemove,
  className,
}: TechBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = getTechMeta(tech);
  const iconSize = size === "sm" ? 12 : 14;

  const icon = meta?.simpleIconSlug && !imgFailed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://cdn.simpleicons.org/${meta.simpleIconSlug}/A1A1AA`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      width={iconSize}
      height={iconSize}
      onError={() => setImgFailed(true)}
      className="shrink-0 opacity-85 group-hover/tech:opacity-100"
    />
  ) : (
    <FallbackTechIcon
      fallbackIcon={meta?.fallbackIcon}
      size={iconSize}
    />
  );

  const body = (
    <>
      {icon}
      <span className="truncate">{tech}</span>
      {typeof count === "number" && count > 1 ? (
        <span className="font-mono text-[10px] text-muted-foreground">
          ×{count}
        </span>
      ) : null}
    </>
  );

  const classes = cn(
    "group/tech inline-flex max-w-full items-center gap-1.5 rounded-sm border border-border bg-background font-mono text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground",
    size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
    className
  );

  if (onRemove) {
    return (
      <span className={classes}>
        {body}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${tech}`}
          className="ml-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <X style={{ width: iconSize, height: iconSize }} />
        </button>
      </span>
    );
  }

  if (clickable) {
    return (
      <Link
        href={`/archive?tech=${encodeURIComponent(tech)}`}
        className={classes}
      >
        {body}
      </Link>
    );
  }

  return <span className={classes}>{body}</span>;
}

function FallbackTechIcon({
  fallbackIcon,
  size,
}: {
  fallbackIcon?: TechDefinitionFallback;
  size: number;
}) {
  const props = { size, "aria-hidden": true as const };
  switch (fallbackIcon) {
    case "database":
      return <Database {...props} />;
    case "cpu":
      return <Cpu {...props} />;
    case "sparkles":
      return <Sparkles {...props} />;
    case "shield":
      return <Shield {...props} />;
    case "terminal":
      return <Terminal {...props} />;
    default:
      return <Code2 {...props} />;
  }
}

type TechDefinitionFallback =
  | "database"
  | "cpu"
  | "sparkles"
  | "shield"
  | "terminal"
  | "code";
