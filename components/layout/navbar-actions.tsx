"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Shield,
  ShieldCheck,
  Star,
  User,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/constants";
import { GithubIcon } from "@/components/icons/social-icons";
import { GlobalSearch } from "@/components/layout/global-search";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { formatStarCount } from "@/lib/github/repo-stars";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

export interface NavUser {
  id: string;
  email?: string;
  username: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  isStaff: boolean;
}

interface NavbarActionsProps {
  user: NavUser | null;
  githubStars: number | null;
}

export function NavbarActions({ user, githubStars }: NavbarActionsProps) {
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const dropdownContainerRef = useRef<HTMLDivElement>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useFocusTrap(drawerRef, drawerOpen, () => setDrawerOpen(false));

  // Close avatar dropdown on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setMenuOpen(false);
      setDrawerOpen(false);
      router.refresh();
    } catch (error) {
      console.error("[navbar] failed to sign out", error);
      setSignOutError("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const displayName = user?.fullName || user?.username || "Builder";
  const initials = displayName.slice(0, 2).toUpperCase();
  const formattedStars =
    githubStars !== null ? formatStarCount(githubStars) : null;

  return (
    <>
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Mobile Search Icon Trigger (Visible below md) */}
        <GlobalSearch variant="icon" className="md:hidden" />

        {/* Desktop GitHub Stars Pill (Visible md+) */}
        <a
          href={SITE_CONFIG.githubRepo}
          target="_blank"
          rel="noreferrer noopener"
          title="Star Project Lyceum on GitHub"
          className="hidden h-9 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:inline-flex"
        >
          <GithubIcon className="size-3.5 text-foreground" />
          <span className="hidden xl:inline">Star</span>
          {formattedStars !== null && (
            <span className="inline-flex items-center gap-1 border-l border-border pl-2 font-mono text-[11px] text-foreground">
              <Star className="size-3 fill-current text-primary" />
              {formattedStars}
            </span>
          )}
        </a>

        {/* Authenticated User Avatar + Dropdown Menu (Desktop & Mobile) */}
        {user ? (
          <div ref={dropdownContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open account menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full border p-0.5 pr-2 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                menuOpen
                  ? "border-foreground/40 bg-secondary"
                  : "border-border bg-card hover:border-foreground/30"
              )}
            >
              <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/80 bg-background">
                {user.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt={displayName}
                    width={28}
                    height={28}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-[10px] font-medium text-foreground">
                    {initials}
                  </span>
                )}
              </span>

              <ChevronDown
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-150",
                  menuOpen && "rotate-180 text-foreground"
                )}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 z-[65] mt-2 w-60 origin-top-right overflow-hidden rounded-md border border-border bg-[#0E0E10]/98 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)] ring-1 ring-white/[0.03] backdrop-blur-md"
              >
                {/* Account Header */}
                <div className="border-b border-border/80 bg-background/60 px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium text-foreground">
                      {displayName}
                    </p>
                    {user.role !== "builder" && (
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[9px] uppercase",
                          user.role === "admin"
                            ? "bg-primary font-medium text-primary-foreground"
                            : "border border-border bg-card text-foreground"
                        )}
                      >
                        {user.role === "admin" ? (
                          <ShieldCheck className="size-2.5" />
                        ) : (
                          <Shield className="size-2.5" />
                        )}
                        <span>
                          {user.role === "admin" ? "Admin" : "Moderator"}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                    @{user.username}
                  </p>
                </div>

                {/* Primary Actions */}
                <div className="space-y-0.5 p-1.5">
                  <Link
                    href={`/@${user.username}`}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-9 items-center gap-2.5 rounded-sm px-2.5 text-xs text-foreground transition-colors hover:bg-accent/90"
                  >
                    <User className="size-3.5 text-muted-foreground" />
                    <span>My Profile</span>
                  </Link>

                  <Link
                    href="/submit"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-9 items-center gap-2.5 rounded-sm px-2.5 text-xs text-foreground transition-colors hover:bg-accent/90"
                  >
                    <Plus className="size-3.5 text-muted-foreground" />
                    <span>Submit a Build</span>
                  </Link>

                  {user.isStaff && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-9 items-center justify-between gap-2 rounded-sm px-2.5 text-xs text-foreground transition-colors hover:bg-accent/90"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <ShieldCheck className="size-3.5 text-primary" />
                        <span>
                          {user.role === "admin"
                            ? "Admin Dashboard"
                            : "Moderation Console"}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3 text-muted-foreground" />
                    </Link>
                  )}
                </div>

                {/* Sign Out */}
                <div className="border-t border-border/80 p-1.5">
                  {signOutError ? (
                    <p role="alert" className="px-2.5 py-2 text-xs text-red-400">
                      {signOutError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-left text-xs text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-foreground disabled:opacity-50"
                  >
                    <LogOut className="size-3.5" />
                    <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Sign in
            </Link>
            <Link
              href="/submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" />
              <span>Submit</span>
            </Link>
          </div>
        )}

        {/* Mobile Hamburger Menu Button (Visible below md) */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="public-navigation-drawer"
          className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:hidden"
        >
          <Menu className="size-4" />
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-60 flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 cursor-default bg-background/80 backdrop-blur-sm"
          />

          <div
            id="public-navigation-drawer"
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-navigation-title"
            className="relative z-10 ml-auto flex h-full w-full max-w-xs flex-col border-l border-border bg-card outline-none"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <LyceumLogo size={28} />
                <h2
                  id="public-navigation-title"
                  className="font-serif text-sm font-medium tracking-[0.16em] uppercase text-foreground"
                >
                  Lyceum
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>

            <nav
              aria-label="Mobile navigation"
              className="flex-1 space-y-1 overflow-y-auto p-4"
            >
              <DrawerLink href="/" onClick={() => setDrawerOpen(false)}>
                Home
              </DrawerLink>
              <DrawerLink href="/archive" onClick={() => setDrawerOpen(false)}>
                The Archive
              </DrawerLink>
              <DrawerLink
                href="/archive?contributors=1"
                onClick={() => setDrawerOpen(false)}
              >
                Collaborate
              </DrawerLink>
              <DrawerLink
                href="/discord"
                onClick={() => setDrawerOpen(false)}
              >
                Discord Community
              </DrawerLink>

              <a
                href={SITE_CONFIG.githubRepo}
                target="_blank"
                rel="noreferrer noopener"
                onClick={() => setDrawerOpen(false)}
                className="flex h-11 items-center justify-between rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <span className="inline-flex items-center gap-2">
                  <GithubIcon className="size-4 text-foreground" />
                  <span>GitHub</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-foreground">
                  {formattedStars !== null && (
                    <>
                      <Star className="size-3 fill-current text-primary" />
                      <span>{formattedStars}</span>
                    </>
                  )}
                  <ArrowUpRight className="size-3.5 text-muted-foreground" />
                </span>
              </a>

              <div className="my-4 border-t border-border" />

              {user ? (
                <>
                  <DrawerLink
                    href={`/@${user.username}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    My Profile (@{user.username})
                  </DrawerLink>
                  <DrawerLink
                    href="/submit"
                    onClick={() => setDrawerOpen(false)}
                  >
                    Submit a Build
                  </DrawerLink>
                  {user.isStaff && (
                    <DrawerLink
                      href="/admin"
                      onClick={() => setDrawerOpen(false)}
                    >
                      {user.role === "admin"
                        ? "Admin Dashboard"
                        : "Moderation Console"}
                    </DrawerLink>
                  )}
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <LogOut className="size-4" />
                    <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                  </button>
                  {signOutError ? (
                    <p role="alert" className="px-3 py-2 text-xs text-red-400">
                      {signOutError}
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="space-y-2 pt-1">
                  <Link
                    href="/submit"
                    onClick={() => setDrawerOpen(false)}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    <Plus className="size-3.5" />
                    <span>Submit a Build</span>
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex h-10 w-full items-center justify-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Sign in
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

function DrawerLink({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex h-11 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}