"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Plus, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface NavbarActionsProps {
  user: {
    id: string;
    email?: string;
    username: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  } | null;
}

export function NavbarActions({ user }: NavbarActionsProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2.5">
        <Link
          href="/login"
          className="inline-flex h-8 items-center justify-center rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          Sign in
        </Link>
        <Link
          href="/login?next=/submit"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-3.5" />
          <span>Submit Project</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {user.isAdmin && (
        <Link
          href="/admin"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          title="BDFL Moderation Queue"
        >
          <ShieldCheck className="size-3.5" />
          <span className="hidden sm:inline">Admin</span>
        </Link>
      )}

      <Link
        href="/submit"
        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        <Plus className="size-3.5" />
        <span className="hidden sm:inline">Submit Project</span>
        <span className="sm:hidden">Submit</span>
      </Link>

      <div className="ml-1 flex items-center gap-2 border-l border-border pl-3">
        <span className="hidden max-w-[110px] truncate font-mono text-xs text-muted-foreground md:inline">
          @{user.username}
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
        >
          <LogOut className="size-3.5" />
        </button>
      </div>
    </div>
  );
}