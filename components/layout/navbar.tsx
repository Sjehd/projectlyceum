import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { NavbarActions } from "@/components/layout/navbar-actions";
import { SITE_CONFIG } from "@/config/constants";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";

async function getNavUser() {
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
      .select("username, avatar_url, role")
      .eq("id", user.id)
      .maybeSingle();

    const fallbackUsername =
      (user.user_metadata?.user_name as string | undefined) ||
      user.email?.split("@")[0] ||
      "builder";
    const role: "admin" | "moderator" | "builder" =
      profile?.role === "admin"
        ? "admin"
        : profile?.role === "moderator"
          ? "moderator"
          : "builder";

    return {
      id: user.id,
      email: user.email,
      username: profile?.username || fallbackUsername,
      avatarUrl:
        profile?.avatar_url ||
        (user.user_metadata?.avatar_url as string | undefined) ||
        null,
      role,
      isStaff: profile?.role === "admin" || profile?.role === "moderator",
    };
  } catch {
    return null;
  }
}

export async function Navbar() {
  const user = await getNavUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-foreground"
          >
            <LyceumLogo
              size={24}
              className="transition-transform duration-200"
            />
            <span className="font-serif text-[13px] font-medium tracking-[0.22em] uppercase">
              Lyceum
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[13px] text-muted-foreground md:flex">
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
            <a
              href={SITE_CONFIG.githubRepo}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <span>Open Source</span>
              <ArrowUpRight className="size-3.5 text-muted-foreground/70" />
            </a>
          </nav>
        </div>

        <NavbarActions user={user} />
      </div>
    </header>
  );
}