import Link from "next/link";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { GlobalSearch } from "@/components/layout/global-search";
import {
  NavbarActions,
  type NavUser,
} from "@/components/layout/navbar-actions";
import { getProjectLyceumStars } from "@/lib/github/repo-stars";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

async function getNavUser(): Promise<NavUser | null> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, full_name, avatar_url, role")
      .eq("id", user.id)
      .maybeSingle();

    const fallbackUsername =
      (user.user_metadata?.user_name as string | undefined) ||
      user.email?.split("@")[0] ||
      "builder";

    const role: UserRole =
      profile?.role === "admin" || profile?.role === "moderator"
        ? profile.role
        : "builder";

    return {
      id: user.id,
      email: user.email,
      username: profile?.username || fallbackUsername,
      fullName:
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        null,
      avatarUrl:
        profile?.avatar_url ||
        (user.user_metadata?.avatar_url as string | undefined) ||
        (user.user_metadata?.picture as string | undefined) ||
        null,
      role,
      isStaff: role === "admin" || role === "moderator",
    };
  } catch {
    return null;
  }
}

export async function Navbar() {
  const [user, githubStars] = await Promise.all([
    getNavUser(),
    getProjectLyceumStars(),
  ]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Prominent Brand Logo + Name (Mobile & Desktop) + Desktop Links */}
        <div className="flex min-w-0 items-center gap-7">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <LyceumLogo
              size={34}
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-serif text-sm font-medium tracking-[0.2em] uppercase sm:text-[15px]">
              Lyceum
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-[13px] text-muted-foreground md:flex"
          >
            <Link
              href="/archive"
              className="transition-colors hover:text-foreground"
            >
              Archive
            </Link>
            <Link
              href="/archive?contributors=1"
              className="transition-colors hover:text-foreground"
            >
              Collaborate
            </Link>
            <Link
              href="/discord"
              className="transition-colors hover:text-foreground"
            >
              Discord
            </Link>
          </nav>
        </div>

        {/* Center/Right: Desktop Command Search Bar */}
        <div className="hidden flex-1 justify-end md:flex">
          <GlobalSearch variant="bar" />
        </div>

        {/* Right: Mobile Search Icon + GitHub Stars + User Avatar Dropdown + Mobile Menu */}
        <NavbarActions user={user} githubStars={githubStars} />
      </div>
    </header>
  );
}