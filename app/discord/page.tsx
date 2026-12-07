import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronUp,
  ClipboardCheck,
  FolderGit2,
  Hash,
  Lock,
  Megaphone,
  MessageSquare,
  Radio,
  ShieldCheck,
  Users,
  Volume2,
} from "lucide-react";
import { LyceumLogo } from "@/components/brand/lyceum-logo";
import { CopyInviteButton } from "@/components/discord/copy-invite-button";
import { DiscordIcon } from "@/components/icons/social-icons";
import { SITE_CONFIG, getUniversityShort } from "@/config/constants";
import { getDiscordLiveStats } from "@/lib/discord/community";
import { createClient, getSupabaseServerEnv } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/format-date";

export const metadata: Metadata = {
  title: "Discord Community · The Courtyard",
  description:
    "Join the official Project Lyceum Discord server - the live workshop for Sri Lankan university student builders and independent makers.",
  openGraph: {
    title: `Discord Community | ${SITE_CONFIG.name}`,
    description:
      "Join Sri Lankan student builders on Discord to share builds, find teammates, and get live archive updates.",
    url: `${SITE_CONFIG.url}/discord`,
    siteName: SITE_CONFIG.name,
    type: "website",
  },
};

interface RecentApprovedBuild {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  university: string;
  category: string;
  upvote_count: number;
  created_at: string;
  profiles: { username: string } | null;
}

type ChannelKind = "rules" | "announcement" | "text" | "forum" | "voice";

interface ChannelEntry {
  name: string;
  type: ChannelKind;
  badge: string;
  locked?: boolean;
  description: string;
}

const CHANNEL_GROUPS: ReadonlyArray<{
  category: string;
  channels: readonly ChannelEntry[];
}> = [
  {
    category: "Start Here",
    channels: [
      {
        name: "rules",
        type: "rules",
        badge: "Read-Only",
        description:
          "Community guidelines, onboarding rules, and links to Project Lyceum documentation.",
      },
      {
        name: "live-archive",
        type: "announcement",
        badge: "Live Webhook",
        description:
          "Automated announcement feed broadcasting every verified student build the moment it is approved.",
      },
    ],
  },
  {
    category: "Contribute",
    channels: [
      {
        name: "contribute",
        type: "text",
        badge: "Contributors",
        locked: true,
        description:
          "Onboarding and active task coordination for open-source contributors building Project Lyceum.",
      },
      {
        name: "contribute-discussions",
        type: "forum",
        badge: "Forum",
        locked: true,
        description:
          "RFCs, architecture proposals, and feature discussions for the core repository.",
      },
      {
        name: "contribute-room",
        type: "voice",
        badge: "Voice",
        locked: true,
        description:
          "Maintainer and contributor sync sessions for code reviews and release planning.",
      },
    ],
  },
  {
    category: "The Courtyard",
    channels: [
      {
        name: "introductions",
        type: "text",
        badge: "Start",
        description:
          "Introduce yourself with your campus, primary stack, and /@username Lyceum profile link.",
      },
      {
        name: "general",
        type: "text",
        badge: "Open",
        description:
          "Everyday builder conversations, WIP screenshots, Sri Lankan tech, and campus life.",
      },
    ],
  },
  {
    category: "Build & Collab",
    channels: [
      {
        name: "find-teammates",
        type: "forum",
        badge: "Forum",
        description:
          "Searchable threads to recruit collaborators across Frontend, Backend, AI/ML, Mobile, and Hardware.",
      },
      {
        name: "build-help",
        type: "forum",
        badge: "Forum",
        description:
          "Debugging assistance, system design advice, and Next.js / Supabase / tooling help.",
      },
      {
        name: "feedback",
        type: "forum",
        badge: "Forum",
        description:
          "Share early prototypes and get honest UI/UX critique before submitting to the Archive.",
      },
    ],
  },
  {
    category: "Open Source",
    channels: [
      {
        name: "lyceum-dev",
        type: "text",
        badge: "AGPL-3.0",
        description:
          "Public engineering updates, issue triage, and pull request coordination for Project Lyceum.",
      },
      {
        name: "github-feed",
        type: "announcement",
        badge: "Live Webhook",
        description:
          "Real-time GitHub commits, pull requests, and releases from projectlyceum/projectlyceum.",
      },
    ],
  },
  {
    category: "Workshop (VC)",
    channels: [
      {
        name: "silent-focus",
        type: "voice",
        badge: "Voice",
        description:
          "Quiet co-working and Pomodoro deep-work room for shipping alongside fellow builders.",
      },
      {
        name: "collab-room-01",
        type: "voice",
        badge: "Voice",
        description:
          "Live pair-programming, screen-share debugging, and community Demo Night sessions.",
      },
    ],
  },
];

const HOUSE_RULES = [
  "Build in public respectfully - critique code and ideas honestly, never attack people.",
  "Keep signal high - use #find-teammates for recruiting, #build-help for debugging, and #feedback for reviews.",
  "No spam, affiliate links, paid course promotions, or unsolicited Discord server invites.",
  "No university assignment or exam dumping - ask for debugging guidance, never ask others to do coursework.",
  "Respect open-source licenses and credit original authors accurately.",
] as const;

function ChannelTypeIcon({ type }: { type: ChannelKind }) {
  switch (type) {
    case "rules":
      return (
        <ClipboardCheck className="size-3.5 shrink-0 text-muted-foreground" />
      );
    case "announcement":
      return <Megaphone className="size-3.5 shrink-0 text-muted-foreground" />;
    case "forum":
      return (
        <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
      );
    case "voice":
      return <Volume2 className="size-3.5 shrink-0 text-muted-foreground" />;
    case "text":
    default:
      return <Hash className="size-3.5 shrink-0 text-muted-foreground" />;
  }
}

async function getRecentLiveArchiveBuilds(): Promise<RecentApprovedBuild[]> {
  const { url, key } = getSupabaseServerEnv();
  if (!url || !key) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select(
        "id, slug, title, tagline, university, category, upvote_count, created_at, profiles:owner_id(username)"
      )
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(3);

    if (error || !data) return [];
    return data as unknown as RecentApprovedBuild[];
  } catch {
    return [];
  }
}

export default async function DiscordCommunityPage() {
  const [discord, recentBuilds] = await Promise.all([
    getDiscordLiveStats(),
    getRecentLiveArchiveBuilds(),
  ]);

  const totalChannels = CHANNEL_GROUPS.reduce(
    (sum, group) => sum + group.channels.length,
    0
  );

  return (
    <div className="lyceum-marble-sheen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Top Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              <span>Home</span>
            </Link>
            <span className="text-border">/</span>
            <span className="font-mono text-foreground">Discord</span>
          </div>

          <span className="inline-flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            <span>Synced with Discord API</span>
          </span>
        </div>

        {/* Hero Community Card */}
        <section className="relative mb-10 overflow-hidden rounded-md border border-border bg-card p-6 sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="lyceum-fluted-bg pointer-events-none absolute inset-0"
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {/* Server Icon */}
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-background sm:size-20">
                {discord.iconUrl ? (
                  <Image
                    src={discord.iconUrl}
                    alt={discord.serverName}
                    width={80}
                    height={80}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <LyceumLogo size={46} />
                )}
              </div>

              <div className="max-w-2xl space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                    <DiscordIcon className="size-3 text-foreground" />
                    <span>The Courtyard · Official Server</span>
                  </span>

                  {discord.onlineCount !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[10px] text-foreground">
                      <span className="size-1.5 rounded-full bg-primary" />
                      <span>{discord.onlineCount} Online Now</span>
                    </span>
                  )}

                  {discord.memberCount !== null && (
                    <span className="rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
                      {discord.memberCount} Members
                    </span>
                  )}
                </div>

                <h1 className="font-serif text-3xl font-medium tracking-[0.04em] text-foreground sm:text-4xl">
                  {discord.serverName} on Discord
                </h1>

                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {discord.serverDescription}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
              <a
                href={discord.inviteUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                <DiscordIcon className="size-4" />
                <span>Accept Invite &amp; Join</span>
                <ArrowUpRight className="size-3.5" />
              </a>

              <CopyInviteButton inviteUrl={discord.inviteUrl} />
            </div>
          </div>

          {/* Live Telemetry Strip */}
          <div className="relative mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            <div className="bg-background/85 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                {discord.onlineCount !== null ? discord.onlineCount : "Active"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Online Builders
              </p>
            </div>
            <div className="bg-background/85 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                {discord.memberCount !== null ? discord.memberCount : "Open"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Total Members
              </p>
            </div>
            <div className="bg-background/85 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                {totalChannels}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Community Channels
              </p>
            </div>
            <div className="bg-background/85 px-4 py-3.5 sm:px-5">
              <p className="font-mono text-lg font-medium text-foreground">
                #{discord.welcomeChannel || "rules"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Landing Channel
              </p>
            </div>
          </div>
        </section>

        {/* Main 12-Column Split: Channel Directory (7 cols) | Live Feeds & Governance (5 cols) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT 7 COLUMNS: Structured Channel Directory */}
          <section className="space-y-6 lg:col-span-7">
            <div className="border-b border-border pb-4">
              <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                Server Architecture
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium tracking-[0.04em] text-foreground">
                Courtyard Channels
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Organized for high signal and low noise-every channel has a clear
                purpose from raw ideas to shipped releases.
              </p>
            </div>

            <div className="space-y-5">
              {CHANNEL_GROUPS.map((group) => (
                <div
                  key={group.category}
                  className="overflow-hidden rounded-md border border-border bg-card"
                >
                  <div className="border-b border-border bg-background/50 px-5 py-3">
                    <h3 className="font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                      {group.category}
                    </h3>
                  </div>

                  <div className="divide-y divide-border">
                    {group.channels.map((ch) => (
                      <div
                        key={ch.name}
                        className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <ChannelTypeIcon type={ch.type} />
                            <span className="font-mono text-xs font-medium text-foreground">
                              {ch.name}
                            </span>
                            {ch.locked && (
                              <Lock
                                className="size-3 shrink-0 text-muted-foreground/70"
                                aria-label="Role-gated channel"
                              />
                            )}
                          </div>

                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {ch.description}
                          </p>
                        </div>

                        <span className="w-fit shrink-0 rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                          {ch.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT 5 COLUMNS: Live Widget Presence, #live-archive Sync & House Rules */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
            {/* Live Widget Online Members (Shown when Discord Server Widget is enabled) */}
            {discord.onlineMembers.length > 0 && (
              <section className="rounded-md border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Radio className="size-3.5 text-primary" />
                    <h2 className="font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                      Online in Courtyard
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {discord.onlineCount ?? discord.onlineMembers.length} active
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {discord.onlineMembers.map((member) => (
                    <div
                      key={member.id}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                    >
                      {member.avatarUrl ? (
                        <Image
                          src={member.avatarUrl}
                          alt={member.username}
                          width={18}
                          height={18}
                          unoptimized
                          className="size-4.5 rounded-full object-cover"
                        />
                      ) : (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                      <span className="max-w-[120px] truncate font-mono text-[11px]">
                        {member.username}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Live #live-archive Webhook Feed (Latest 3 Builds) */}
            <section className="overflow-hidden rounded-md border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                    Webhook Sync · #live-archive
                  </p>
                  <h2 className="mt-0.5 text-sm font-medium text-foreground">
                    Latest Broadcasts to Discord
                  </h2>
                </div>
                <Link
                  href="/archive"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <span>Archive</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>

              {recentBuilds.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-2">
                  <FolderGit2 className="mx-auto size-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    Approved builds automatically post to{" "}
                    <span className="font-mono text-foreground">
                      #live-archive
                    </span>{" "}
                    as soon as they go live.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {recentBuilds.map((build) => (
                    <Link
                      key={build.id}
                      href={`/p/${build.slug}`}
                      className="block px-5 py-3.5 transition-colors hover:bg-secondary/40"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
                        <span>
                          {getUniversityShort(build.university)} ·{" "}
                          {build.category}
                        </span>
                        <span>{formatDate(build.created_at)}</span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-foreground">
                        {build.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="truncate font-mono">
                          @{build.profiles?.username || "builder"}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 font-mono">
                          <ChevronUp className="size-3" />
                          {build.upvote_count}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Roles & House Rules */}
            <section className="rounded-md border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <h2 className="font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                    House Rules &amp; Roles
                  </h2>
                </div>
                <Users className="size-3.5 text-muted-foreground" />
              </div>

              <div className="rounded-sm border border-border bg-background p-3.5 text-xs space-y-1">
                <p className="font-mono text-[10px] tracking-wider uppercase text-foreground">
                  Unlock · Shipped Builder Role
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  Publish at least one verified project on{" "}
                  <Link
                    href="/submit"
                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                  >
                    Project Lyceum
                  </Link>{" "}
                  and share your{" "}
                  <span className="font-mono text-foreground">/@username</span>{" "}
                  profile in{" "}
                  <span className="font-mono text-foreground">
                    #introductions
                  </span>
                  .
                </p>
              </div>

              <ol className="space-y-2.5 pl-4 text-xs leading-relaxed text-muted-foreground list-decimal marker:font-mono marker:text-[11px] marker:text-foreground">
                {HOUSE_RULES.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}