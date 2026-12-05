"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  FolderKanban,
  LayoutDashboard,
  Menu,
  ScrollText,
  Shield,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type { StaffRole } from "@/lib/auth/admin";
import { cn } from "@/lib/utils";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";

export interface AdminNavCounts {
  pendingProjects: number;
  approvedProjects: number;
  rejectedProjects: number;
  totalBuilders: number;
}

interface AdminShellProps {
  role: StaffRole;
  username: string;
  fullName: string | null;
  counts: AdminNavCounts;
  children: ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: "overview" | "queue" | "projects" | "users" | "audit";
  badge?: number;
  adminOnly?: boolean;
}

function NavIcon({
  name,
  className,
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  switch (name) {
    case "overview":
      return <LayoutDashboard className={className} />;
    case "queue":
      return <Clock className={className} />;
    case "projects":
      return <FolderKanban className={className} />;
    case "users":
      return <Users className={className} />;
    case "audit":
      return <ScrollText className={className} />;
  }
}

export function AdminShell({
  role,
  username,
  fullName,
  counts,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  const isAdmin = role === "admin";
  useFocusTrap(drawerRef, mobileMenuOpen, () => setMobileMenuOpen(false));

  const navItems: NavItem[] = [
    {
      href: "/admin",
      label: "Overview",
      description: "System health & queue pulse",
      icon: "overview",
    },
    {
      href: "/admin/queue",
      label: "Moderation Queue",
      description: "Approve or reject builds",
      icon: "queue",
      badge: counts.pendingProjects,
    },
    {
      href: "/admin/projects",
      label: "All Builds",
      description: "Feature, edit, or moderate",
      icon: "projects",
      badge: counts.approvedProjects,
    },
    {
      href: "/admin/users",
      label: "Builders & Roles",
      description: "Manage users & moderators",
      icon: "users",
      badge: counts.totalBuilders,
      adminOnly: true,
    },
    {
      href: "/admin/audit",
      label: "Audit Log",
      description: "Immutable moderation ledger",
      icon: "audit",
    },
  ];

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  function isActivePath(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex flex-col space-y-6">
      {/* Staff Clearance Identity Card */}
      <div className="rounded-md border border-border bg-background p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase",
              isAdmin
                ? "border-primary/40 bg-primary text-primary-foreground font-medium"
                : "border-border bg-card text-foreground"
            )}
          >
            {isAdmin ? (
              <ShieldCheck className="size-3" />
            ) : (
              <Shield className="size-3 text-muted-foreground" />
            )}
            <span>{isAdmin ? "Admin" : "Moderator"}</span>
          </span>

          <span className="font-mono text-[10px] text-muted-foreground">
            LIVE
          </span>
        </div>

        <Link href={`/@${username}`} className="block min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          <p className="truncate text-sm font-medium text-foreground">
            {fullName || `@${username}`}
          </p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            @{username}
          </p>
        </Link>
      </div>

      {/* Primary Console Navigation */}
      <nav aria-label="Admin Console Navigation" className="space-y-1.5">
        <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
          Console
        </p>

        {visibleItems.map((item) => {
          const active = isActivePath(item.href);
          const isUrgentQueue =
            item.href === "/admin/queue" && (item.badge ?? 0) > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "group flex items-center justify-between gap-2 rounded-md border px-3 py-2.5 transition-colors",
                active
                  ? "border-foreground/30 bg-secondary text-foreground"
                  : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-background/70 hover:text-foreground"
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <NavIcon
                  name={item.icon}
                  className={cn(
                    "size-4 shrink-0",
                    active
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{item.label}</p>
                  <p className="truncate text-[10px] text-muted-foreground/80">
                    {item.description}
                  </p>
                </div>
              </div>

              {typeof item.badge === "number" && (
                <span
                  className={cn(
                    "shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[10px]",
                    isUrgentQueue
                      ? "bg-primary font-medium text-primary-foreground"
                      : "border border-border bg-background text-muted-foreground"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Quick External Context Links */}
      <div className="space-y-1.5 border-t border-border pt-4">
        <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
          Platform
        </p>
        <Link
          href="/archive"
          className="flex items-center justify-between rounded-md px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
        >
          <span>Public Archive</span>
          <ArrowUpRight className="size-3.5 opacity-60" />
        </Link>
        <Link
          href={`/@${username}`}
          className="flex items-center justify-between rounded-md px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
        >
          <span>My Builder Profile</span>
          <ArrowUpRight className="size-3.5 opacity-60" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="lyceum-marble-sheen min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Mobile Console Header Strip */}
        <div className="mb-6 flex items-center justify-between rounded-md border border-border bg-card px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            {isAdmin ? (
              <ShieldCheck className="size-4 text-primary" />
            ) : (
              <Shield className="size-4 text-muted-foreground" />
            )}
            <span className="font-serif text-xs font-medium tracking-[0.14em] uppercase text-foreground">
              {isAdmin ? "Admin Console" : "Moderator Console"}
            </span>
            {counts.pendingProjects > 0 && (
              <span className="rounded-sm bg-primary px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary-foreground">
                {counts.pendingProjects} pending
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-mobile-drawer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground"
          >
            <Menu className="size-3.5" />
            <span>Menu</span>
          </button>
        </div>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-navigation-title"
          >
            <button
              type="button"
              aria-label="Close admin menu"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 cursor-default bg-background/80 backdrop-blur-sm"
            />
            <div
              id="admin-mobile-drawer"
              ref={drawerRef}
              tabIndex={-1}
              className="relative z-10 flex h-full w-full max-w-xs flex-col border-r border-border bg-card shadow-2xl outline-none"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <span id="admin-navigation-title" className="font-serif text-xs font-medium tracking-[0.16em] uppercase text-foreground">
                  Lyceum Control
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{sidebarContent}</div>
            </div>
          </div>
        )}

        {/* 12-Column Desktop Console Layout */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Sticky Desktop Rail (3 Columns) */}
          <aside className="hidden rounded-md border border-border bg-card p-4 lg:sticky lg:top-24 lg:col-span-3 lg:block">
            {sidebarContent}
          </aside>

          {/* Active Console Workspace (9 Columns) */}
          <div className="min-w-0 lg:col-span-9">{children}</div>
        </div>
      </div>
    </div>
  );
}