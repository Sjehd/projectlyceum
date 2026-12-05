"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Shield,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/constants";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { createClient } from "@/lib/supabase/client";

interface NavbarActionsProps {
  user: {
    id: string;
    email?: string;
    username: string;
    avatarUrl: string | null;
    role: "admin" | "moderator" | "builder";
    isStaff: boolean;
  } | null;
}

export function NavbarActions({ user }: NavbarActionsProps) {
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    function handleMouseDown(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [accountOpen]);

  useFocusTrap(drawerRef, drawerOpen, () => setDrawerOpen(false));

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setDrawerOpen(false);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <div className="hidden items-center gap-2 md:flex">
        {user ? (
          <>
            {user.isStaff && (
              <Link
                href="/admin"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                title="Moderation Control Center"
              >
                <ShieldCheck className="size-3.5" />
                <span>Control Center</span>
              </Link>
            )}
            <Link
              href="/submit"
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" />
              Submit Project
            </Link>
            <div ref={accountRef} className="relative ml-1 border-l border-border pl-3">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                className="flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {user.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    className="size-5 rounded-sm border border-border object-cover"
                  />
                ) : (
                  <span className="flex size-5 items-center justify-center rounded-sm border border-border bg-background font-mono text-[9px] text-foreground">
                    {user.username.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[110px] truncate font-mono">
                  @{user.username}
                </span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-md border border-border bg-[#0E0E10]/98 p-1.5 ring-1 ring-white/[0.03] backdrop-blur-md shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)]">
                  <div className="border-b border-border/80 px-3 py-3">
                    <Link
                      href={`/@${user.username}`}
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-sm text-sm font-medium text-foreground hover:text-primary"
                    >
                      @{user.username}
                    </Link>
                    {user.role !== "builder" && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {user.role === "admin" ? (
                          <ShieldCheck className="size-2.5 text-primary" />
                        ) : (
                          <Shield className="size-2.5" />
                        )}
                        {user.role === "admin" ? "Admin" : "Moderator"}
                      </span>
                    )}
                  </div>
                  <div className="py-1">
                    <Link
                      href={`/@${user.username}`}
                      onClick={() => setAccountOpen(false)}
                      className="flex h-9 items-center rounded-sm px-3 text-xs text-muted-foreground hover:bg-accent/90 hover:text-foreground"
                    >
                      My Profile
                    </Link>
                    <Link
                      href="/submit"
                      onClick={() => setAccountOpen(false)}
                      className="flex h-9 items-center rounded-sm px-3 text-xs text-muted-foreground hover:bg-accent/90 hover:text-foreground"
                    >
                      Submit Project
                    </Link>
                    {user.isStaff && (
                      <Link
                        href="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex h-9 items-center rounded-sm px-3 text-xs text-muted-foreground hover:bg-accent/90 hover:text-foreground"
                      >
                        Control Center
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="flex h-9 w-full items-center gap-2 border-t border-border/80 px-3 text-left text-xs text-muted-foreground hover:bg-accent/90 hover:text-foreground disabled:opacity-50"
                  >
                    <LogOut className="size-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="inline-flex h-8 items-center justify-center rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Sign in
            </Link>
            <Link
              href="/submit"
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" />
              Submit Project
            </Link>
          </>
        )}
      </div>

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

      {drawerOpen && (
        <div className="fixed inset-0 z-[60] flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
          />
          <div
            id="public-navigation-drawer"
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-navigation-title"
            className="relative z-10 ml-auto flex h-full w-full max-w-sm flex-col border-l border-border bg-card outline-none"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2
                id="public-navigation-title"
                className="font-serif text-sm font-medium tracking-[0.14em] uppercase text-foreground"
              >
                Project Lyceum
              </h2>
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
              <DrawerLink
                href="/archive"
                onClick={() => setDrawerOpen(false)}
              >
                The Archive
              </DrawerLink>
              <DrawerLink
                href="/archive?contributors=1"
                onClick={() => setDrawerOpen(false)}
              >
                Collaborate
              </DrawerLink>
              <a
                href={SITE_CONFIG.githubRepo}
                target="_blank"
                rel="noreferrer noopener"
                onClick={() => setDrawerOpen(false)}
                className="flex h-11 items-center justify-between rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Open Source (GitHub)
                <ArrowUpRight className="size-3.5" />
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
                    Submit Project
                  </DrawerLink>
                  {user.isStaff && (
                    <DrawerLink
                      href="/admin"
                      onClick={() => setDrawerOpen(false)}
                    >
                      Control Center
                    </DrawerLink>
                  )}
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <LogOut className="size-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <DrawerLink
                    href="/login"
                    onClick={() => setDrawerOpen(false)}
                  >
                    Sign in
                  </DrawerLink>
                  <DrawerLink
                    href="/submit"
                    onClick={() => setDrawerOpen(false)}
                  >
                    Submit Project
                  </DrawerLink>
                </>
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
