import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import {
  LyceumFallbackCard,
  LyceumOgMark,
  fetchSafeOgAvatar,
  loadOgFonts,
  truncateText,
} from "@/lib/og/shared";
import { getUniversityShort } from "@/config/constants";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{1,38}[a-z0-9]$/;

function parseHandle(rawHandle: string): string | null {
  let decoded = rawHandle;
  try {
    decoded = decodeURIComponent(rawHandle);
  } catch {
    return null;
  }
  if (!decoded.startsWith("@")) return null;
  const username = decoded.slice(1).toLowerCase().trim();
  return USERNAME_REGEX.test(username) ? username : null;
}

export default async function BuilderOgImage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const fonts = await loadOgFonts();
  const { handle } = await params;
  const username = parseHandle(handle);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!username || !url || !key) {
    return new ImageResponse(
      <LyceumFallbackCard
        title="Builder Not Found"
        subtitle="Verified builders on Project Lyceum"
      />,
      { ...size, fonts }
    );
  }

  try {
    const supabase = createClient(url, key);
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, full_name, bio, avatar_url, university, role")
      .eq("username", username)
      .maybeSingle();

    if (profileError || !profile) {
      return new ImageResponse(
        <LyceumFallbackCard
          title="Builder Not Found"
          subtitle="Verified builders on Project Lyceum"
        />,
        { ...size, fonts }
      );
    }

    const { data: projects } = await supabase
      .from("projects")
      .select("upvote_count, github_stars, tech_stack")
      .eq("owner_id", profile.id)
      .eq("is_approved", true);

    let approvedBuilds = 0;
    let upvotes = 0;
    let stars = 0;
    const stackCounts = new Map<string, number>();
    if (projects) {
      approvedBuilds = projects.length;
      for (const project of projects) {
        upvotes += Number(project.upvote_count || 0);
        stars += Number(project.github_stars || 0);
        if (Array.isArray(project.tech_stack)) {
          for (const rawTag of project.tech_stack) {
            const tag = truncateText(String(rawTag), 18);
            if (tag) stackCounts.set(tag, (stackCounts.get(tag) || 0) + 1);
          }
        }
      }
    }

    const topStack = Array.from(stackCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag]) => tag);
    const avatar = await fetchSafeOgAvatar(profile.avatar_url);
    const displayName = truncateText(
      profile.full_name || profile.username,
      42
    );
    const monogram = (profile.full_name || profile.username)
      .slice(0, 2)
      .toUpperCase();
    const campus = getUniversityShort(String(profile.university));
    const roleLabel =
      profile.role === "admin"
        ? "ADMIN"
        : profile.role === "moderator"
          ? "MODERATOR"
          : null;

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            position: "relative",
            backgroundColor: "#0A0A0B",
            color: "#FAFAFA",
            padding: "48px",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 24,
              top: 24,
              right: 24,
              bottom: 24,
              border: "1px solid #1F1F23",
              display: "flex",
            }}
          />
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <LyceumOgMark size={50} />
                <div
                  style={{
                    display: "flex",
                    fontFamily: "Cinzel",
                    fontSize: 20,
                    letterSpacing: 4,
                  }}
                >
                  PROJECT LYCEUM
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                {roleLabel ? (
                  <div
                    style={{
                      display: "flex",
                      border: "1px solid #1F1F23",
                      borderRadius: 999,
                      padding: "8px 14px",
                      fontFamily: "JetBrains Mono",
                      fontSize: 14,
                      color: "#A1A1AA",
                    }}
                  >
                    {roleLabel}
                  </div>
                ) : null}
                <div
                  style={{
                    display: "flex",
                    border: "1px solid #1F1F23",
                    borderRadius: 999,
                    padding: "8px 14px",
                    fontFamily: "JetBrains Mono",
                    fontSize: 14,
                    color: "#A1A1AA",
                  }}
                >
                  {campus}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                maxWidth: "1040px",
              }}
            >
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt=""
                  width={104}
                  height={104}
                  style={{
                    width: "104px",
                    height: "104px",
                    borderRadius: "6px",
                    border: "1px solid #1F1F23",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "104px",
                    height: "104px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                    border: "1px solid #1F1F23",
                    backgroundColor: "#0E0E10",
                    fontFamily: "Cinzel",
                    fontSize: 38,
                  }}
                >
                  {monogram}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxWidth: "820px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontFamily: "Cinzel",
                    fontSize: 52,
                    lineHeight: 1,
                  }}
                >
                  {displayName}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontFamily: "JetBrains Mono",
                    fontSize: 20,
                    color: "#A1A1AA",
                  }}
                >
                  @{profile.username}
                </div>
                {profile.bio ? (
                  <div
                    style={{
                      display: "flex",
                      maxWidth: "820px",
                      marginTop: 4,
                      fontFamily: "Inter",
                      fontSize: 20,
                      lineHeight: 1.35,
                      color: "#A1A1AA",
                    }}
                  >
                    {truncateText(profile.bio, 140)}
                  </div>
                ) : null}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid #1F1F23",
                paddingTop: 18,
              }}
            >
              <div style={{ display: "flex", gap: 10 }}>
                {[
                  ["VERIFIED BUILDS", approvedBuilds],
                  ["UPVOTES", upvotes],
                  ["GITHUB STARS", stars],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    style={{
                      width: "150px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      border: "1px solid #1F1F23",
                      borderRadius: 6,
                      backgroundColor: "#0E0E10",
                      padding: "12px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        fontFamily: "JetBrains Mono",
                        fontSize: 12,
                        color: "#A1A1AA",
                      }}
                    >
                      {String(label)}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        fontFamily: "Inter",
                        fontSize: 24,
                        color: "#FAFAFA",
                      }}
                    >
                      {String(value)}
                    </div>
                  </div>
                ))}
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8 }}>
                  {topStack.map((tag) => (
                    <div
                      key={tag}
                      style={{
                        display: "flex",
                        border: "1px solid #1F1F23",
                        borderRadius: 6,
                        padding: "8px 10px",
                        fontFamily: "JetBrains Mono",
                        fontSize: 13,
                        color: "#FAFAFA",
                      }}
                    >
                      {tag}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontFamily: "JetBrains Mono",
                    fontSize: 16,
                    color: "#A1A1AA",
                  }}
                >
                  /@{profile.username}
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
      { ...size, fonts }
    );
  } catch {
    return new ImageResponse(
      <LyceumFallbackCard
        title="Builder Profile"
        subtitle="Verified builders on Project Lyceum"
      />,
      { ...size, fonts }
    );
  }
}
