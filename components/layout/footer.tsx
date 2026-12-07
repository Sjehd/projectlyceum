import Link from "next/link";
import { ArrowUpRight, Heart } from "lucide-react";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { GithubIcon } from "@/components/icons/social-icons";
import { SITE_CONFIG } from "@/config/constants";

function getCurrentColomboYear(): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    year: "numeric",
  }).format(new Date());
  const parsed = Number.parseInt(formatted, 10);
  return Number.isFinite(parsed) ? parsed : new Date().getUTCFullYear();
}

export function Footer() {
  const currentYear = getCurrentColomboYear();

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Main Multi-Section Grid */}
        <div className="grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Section 1: Brand Identity (5 cols) */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-5">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 rounded-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <LyceumLogo
                size={34}
                className="transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-serif text-sm font-medium tracking-[0.2em] uppercase sm:text-[15px]">
                Lyceum
              </span>
            </Link>

            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              <span className="text-foreground">{SITE_CONFIG.tagline}</span>{" "}
              A permanent, curated open-source sanctuary for Sri Lankan
              university student builders and independent makers.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={SITE_CONFIG.githubRepo}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                <GithubIcon className="size-3.5 text-foreground" />
                <span>projectlyceum</span>
                <ArrowUpRight className="size-3 opacity-70" />
              </a>

              <Link
                href="/docs/license"
                className="inline-flex h-8 items-center rounded-md border border-border bg-card px-2.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                AGPL-3.0
              </Link>
            </div>
          </div>

          {/* Section 2: Platform (2 cols) */}
          <div className="space-y-3.5 lg:col-span-2">
            <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-foreground">
              Platform
            </h2>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/archive"
                  className="transition-colors hover:text-foreground"
                >
                  The Archive
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?featured=1"
                  className="transition-colors hover:text-foreground"
                >
                  Featured Builds
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?contributors=1"
                  className="transition-colors hover:text-foreground"
                >
                  Collaborate
                </Link>
              </li>
              <li>
                <Link
                  href="/submit"
                  className="transition-colors hover:text-foreground"
                >
                  Submit a Build
                </Link>
              </li>
            </ul>
          </div>

          {/* Section 3: Open Source & Legal - Rendered In-Site (3 cols) */}
          <div className="space-y-3.5 lg:col-span-3">
            <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-foreground">
              Open Source &amp; Legal
            </h2>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/docs/contributing"
                  className="transition-colors hover:text-foreground"
                >
                  Contribute
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/governance"
                  className="transition-colors hover:text-foreground"
                >
                  Governance
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/security"
                  className="transition-colors hover:text-foreground"
                >
                  Security Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/license"
                  className="transition-colors hover:text-foreground"
                >
                  AGPL-3.0 License
                </Link>
              </li>
            </ul>
          </div>

          {/* Section 4: Community (2 cols) */}
          <div className="space-y-3.5 lg:col-span-2">
            <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase text-foreground">
              Community
            </h2>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link
                  href="/discord"
                  className="transition-colors hover:text-foreground"
                >
                  Discord Server
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="transition-colors hover:text-foreground"
                >
                  Builder Access
                </Link>
              </li>
              <li>
                <a
                  href={`${SITE_CONFIG.githubRepo}/issues`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                >
                  <span>Issues</span>
                  <ArrowUpRight className="size-3 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href={`${SITE_CONFIG.githubRepo}/discussions`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                >
                  <span>Discussions</span>
                  <ArrowUpRight className="size-3 opacity-60" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Architectural Credit & Auto-Year Bar */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border py-6 text-xs text-muted-foreground sm:flex-row">
          <p className="font-mono text-[11px]">
            © {currentYear} {SITE_CONFIG.name}. All rights reserved under{" "}
            <Link
              href="/docs/license"
              className="text-foreground/85 underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              AGPL-3.0
            </Link>
            .
          </p>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Built with</span>
            <Heart
              className="size-3.5 fill-foreground text-foreground"
              aria-hidden="true"
            />
            <span>for Sri Lankan builders</span>
          </p>
        </div>
      </div>
    </footer>
  );
}