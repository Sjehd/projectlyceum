import { SITE_CONFIG, getUniversityShort } from "@/config/constants";

interface SubmissionNotificationPayload {
  event: "submitted" | "resubmitted";
  title: string;
  slug: string;
  tagline: string;
  university: string;
  category: string;
  username: string;
  repoUrl: string | null;
  lookingForContributors: boolean;
}

interface ApprovedArchiveNotificationPayload {
  title: string;
  slug: string;
  tagline: string;
  thumbnailUrl: string;
  university: string;
  category: string;
  username: string;
  techStack: string[];
  lookingForContributors: boolean;
}

function isValidDiscordWebhookUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    return (
      (url.hostname === "discord.com" || url.hostname === "discordapp.com") &&
      url.pathname.startsWith("/api/webhooks/")
    );
  } catch {
    return false;
  }
}

export async function notifyBdflSubmission(
  payload: SubmissionNotificationPayload
): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!isValidDiscordWebhookUrl(webhookUrl)) return;

  const isResubmission = payload.event === "resubmitted";
  const inspectUrl = `${SITE_CONFIG.url}/p/${payload.slug}`;
  const queueUrl = `${SITE_CONFIG.url}/admin/queue`;

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: isResubmission
              ? "Build Resubmitted for Review"
              : "New Build Pending Review",
            color: isResubmission ? 0xa1a1aa : 0xfafafa,
            fields: [
              { name: "Project", value: payload.title, inline: false },
              { name: "Builder", value: `@${payload.username}`, inline: true },
              {
                name: "Campus",
                value: getUniversityShort(payload.university),
                inline: true,
              },
              { name: "Discipline", value: payload.category, inline: true },
              { name: "Tagline", value: payload.tagline, inline: false },
              {
                name: "Repository",
                value: payload.repoUrl || "Not provided (Private / Closed Source)",
                inline: false,
              },
              {
                name: "Collaboration",
                value: payload.lookingForContributors
                  ? "Seeking contributors"
                  : "Not recruiting",
                inline: true,
              },
              {
                name: "Links",
                value: `[Inspect Preview](${inspectUrl}) · [Open Queue](${queueUrl})`,
                inline: false,
              },
            ],
            footer: { text: "Project Lyceum Moderation" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("[discord] moderation webhook returned", response.status);
    }
  } catch (error) {
    console.error("[discord] failed to send moderation notification", error);
  }
}

/**
 * Announces newly approved builds to the public #live-archive Discord channel.
 */
export async function notifyLiveArchiveApproved(
  payload: ApprovedArchiveNotificationPayload
): Promise<void> {
  const webhookUrl = process.env.DISCORD_ARCHIVE_WEBHOOK_URL;
  if (!isValidDiscordWebhookUrl(webhookUrl)) return;

  const projectUrl = `${SITE_CONFIG.url}/p/${payload.slug}`;
  const profileUrl = `${SITE_CONFIG.url}/@${payload.username}`;
  const stackLine =
    payload.techStack.length > 0
      ? payload.techStack
          .slice(0, 6)
          .map((t) => `\`${t}\``)
          .join(" ")
      : "-";

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            author: {
              name: `@${payload.username} · ${getUniversityShort(payload.university)}`,
              url: profileUrl,
            },
            title: payload.title,
            url: projectUrl,
            description: payload.tagline,
            color: 0xfafafa,
            fields: [
              { name: "Discipline", value: payload.category, inline: true },
              {
                name: "Contributors",
                value: payload.lookingForContributors
                  ? "Seeking Contributors"
                  : "Showcase",
                inline: true,
              },
              { name: "Stack", value: stackLine, inline: false },
            ],
            image: /^https?:\/\//i.test(payload.thumbnailUrl)
              ? { url: payload.thumbnailUrl }
              : undefined,
            footer: { text: "Project Lyceum · Live Archive" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("[discord] live-archive webhook returned", response.status);
    }
  } catch (error) {
    console.error("[discord] failed to post approved build", error);
  }
}