import Link from "next/link";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { SITE_CONFIG } from "@/config/constants";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3.5">
          <LyceumLogo size={20} className="opacity-75" />
          <div className="space-y-0.5">
            <p className="font-serif text-xs tracking-[0.18em] uppercase text-foreground">
              {SITE_CONFIG.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {SITE_CONFIG.tagline} Open-source infrastructure for Sri Lankan
              student builders.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <a
            href={SITE_CONFIG.githubRepo}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            GitHub
          </a>
          <a
            href={`${SITE_CONFIG.githubRepo}/blob/main/CONTRIBUTING.md`}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            Contribute
          </a>
          <a
            href={`${SITE_CONFIG.githubRepo}/blob/main/GOVERNANCE.md`}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-foreground"
          >
            Governance
          </a>
          <Link
            href="/login"
            className="transition-colors hover:text-foreground"
          >
            Builder Access
          </Link>
          <span className="font-mono text-[11px] text-muted-foreground/60">
            MIT · 2026
          </span>
        </div>
      </div>
    </footer>
  );
}