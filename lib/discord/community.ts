import { SITE_CONFIG } from "@/config/constants";

export interface DiscordOnlineMember {
  id: string;
  username: string;
  status: string;
  avatarUrl: string | null;
}

export interface DiscordVoiceChannel {
  id: string;
  name: string;
}

export interface DiscordLiveStats {
  isLive: boolean;
  serverName: string;
  serverDescription: string | null;
  iconUrl: string | null;
  memberCount: number | null;
  onlineCount: number | null;
  boostCount: number;
  welcomeChannel: string | null;
  inviteCode: string;
  inviteUrl: string;
  onlineMembers: DiscordOnlineMember[];
  voiceChannels: DiscordVoiceChannel[];
}

interface DiscordInviteApiResponse {
  code?: string;
  approximate_member_count?: number;
  approximate_presence_count?: number;
  guild?: {
    id?: string;
    name?: string;
    icon?: string | null;
    description?: string | null;
    premium_subscription_count?: number;
  };
  channel?: {
    name?: string;
  };
}

interface DiscordWidgetApiResponse {
  presence_count?: number;
  channels?: Array<{ id?: string; name?: string }>;
  members?: Array<{
    id?: string;
    username?: string;
    status?: string;
    avatar_url?: string;
  }>;
}

export async function getDiscordLiveStats(): Promise<DiscordLiveStats> {
  const inviteCode = SITE_CONFIG.discordInviteCode;
  const fallback: DiscordLiveStats = {
    isLive: false,
    serverName: "Project Lyceum",
    serverDescription:
      "The live workshop and community courtyard for Sri Lankan university student builders and independent makers.",
    iconUrl: null,
    memberCount: null,
    onlineCount: null,
    boostCount: 0,
    welcomeChannel: "welcome-and-rules",
    inviteCode,
    inviteUrl: SITE_CONFIG.discordInvite,
    onlineMembers: [],
    voiceChannels: [],
  };

  try {
    const inviteRes = await fetch(
      `https://discord.com/api/v10/invites/${encodeURIComponent(
        inviteCode
      )}?with_counts=true&with_expiration=true`,
      {
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(3500),
        headers: {
          Accept: "application/json",
          "User-Agent": "Project-Lyceum-App",
        },
      }
    );

    if (!inviteRes.ok) {
      return fallback;
    }

    const inviteData = (await inviteRes.json()) as DiscordInviteApiResponse;
    const guildId = inviteData.guild?.id;
    const iconHash = inviteData.guild?.icon;

    const iconUrl =
      guildId && iconHash
        ? `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.png?size=128`
        : null;

    let onlineMembers: DiscordOnlineMember[] = [];
    let voiceChannels: DiscordVoiceChannel[] = [];
    let widgetPresenceCount: number | null = null;

    // Optional: If Server Widget is enabled in Discord Server Settings -> Widget,
    // fetch live online members & voice channels at $0 cost.
    if (guildId) {
      try {
        const widgetRes = await fetch(
          `https://discord.com/api/guilds/${encodeURIComponent(guildId)}/widget.json`,
          {
            next: { revalidate: 120 },
            signal: AbortSignal.timeout(2500),
            headers: { Accept: "application/json" },
          }
        );

        if (widgetRes.ok) {
          const widgetData =
            (await widgetRes.json()) as DiscordWidgetApiResponse;

          if (typeof widgetData.presence_count === "number") {
            widgetPresenceCount = widgetData.presence_count;
          }

          if (Array.isArray(widgetData.members)) {
            onlineMembers = widgetData.members
              .filter((m) => Boolean(m.id && m.username))
              .slice(0, 12)
              .map((m) => ({
                id: String(m.id),
                username: String(m.username),
                status: String(m.status || "online"),
                avatarUrl:
                  typeof m.avatar_url === "string" &&
                  /^https?:\/\//i.test(m.avatar_url)
                    ? m.avatar_url
                    : null,
              }));
          }

          if (Array.isArray(widgetData.channels)) {
            voiceChannels = widgetData.channels
              .filter((c) => Boolean(c.id && c.name))
              .slice(0, 6)
              .map((c) => ({
                id: String(c.id),
                name: String(c.name),
              }));
          }
        }
      } catch {
        // Widget is optional - silently continue with invite stats
      }
    }

    const memberCount =
      typeof inviteData.approximate_member_count === "number"
        ? inviteData.approximate_member_count
        : null;

    const onlineCount =
      typeof inviteData.approximate_presence_count === "number"
        ? inviteData.approximate_presence_count
        : widgetPresenceCount;

    return {
      isLive: true,
      serverName: inviteData.guild?.name || fallback.serverName,
      serverDescription:
        inviteData.guild?.description || fallback.serverDescription,
      iconUrl,
      memberCount,
      onlineCount,
      boostCount: inviteData.guild?.premium_subscription_count ?? 0,
      welcomeChannel: inviteData.channel?.name || fallback.welcomeChannel,
      inviteCode,
      inviteUrl: SITE_CONFIG.discordInvite,
      onlineMembers,
      voiceChannels,
    };
  } catch {
    return fallback;
  }
}