import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import {
  LyceumFallbackCard,
  LyceumOgMark,
  loadOgFonts,
  truncateText,
} from "@/lib/og/shared";
import { getUniversityShort } from "@/config/constants";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProjectOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const fonts = await loadOgFonts();
  const { slug } = await params;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return new ImageResponse(
      <LyceumFallbackCard
        title="Project Lyceum"
        subtitle="Verified open-source student builds"
      />,
      { ...size, fonts }
    );
  }

  try {
    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from("projects")
      .select(
        "title, tagline, university, category, tech_stack, looking_for_contributors, upvote_count, github_stars, profiles:owner_id(username)"
      )
      .eq("slug", slug)
      .eq("is_approved", true)
      .maybeSingle();

    if (error || !data) {
      return new ImageResponse(
        <LyceumFallbackCard
          title="Project Lyceum"
          subtitle="Verified open-source student builds"
        />,
        { ...size, fonts }
      );
    }

    const profile = Array.isArray(data.profiles)
      ? data.profiles[0]
      : data.profiles;
    const username =
      typeof profile?.username === "string" ? profile.username : "builder";
    const title = truncateText(String(data.title), 65);
    const tagline = truncateText(String(data.tagline), 135);
    const campus = getUniversityShort(String(data.university));
    const category = truncateText(String(data.category), 28);
    const tech = Array.isArray(data.tech_stack)
      ? data.tech_stack.slice(0, 5).map((item) => truncateText(String(item), 18))
      : [];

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
                  LYCEUM
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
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
                  {category}
                </div>
                {data.looking_for_contributors ? (
                  <div
                    style={{
                      display: "flex",
                      borderRadius: 999,
                      backgroundColor: "#FAFAFA",
                      color: "#0A0A0B",
                      padding: "8px 14px",
                      fontFamily: "JetBrains Mono",
                      fontSize: 14,
                    }}
                  >
                    SEEKING CONTRIBUTORS
                  </div>
                ) : null}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
                maxWidth: "1040px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontFamily: "Cinzel",
                  fontSize: title.length > 48 ? 48 : 56,
                  lineHeight: 1.05,
                }}
              >
                {title}
              </div>
              <div
                style={{
                  display: "flex",
                  maxWidth: "920px",
                  fontFamily: "Inter",
                  fontSize: 24,
                  lineHeight: 1.35,
                  color: "#A1A1AA",
                }}
              >
                {tagline}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {tech.map((item) => (
                  <div
                    key={item}
                    style={{
                      display: "flex",
                      border: "1px solid #1F1F23",
                      borderRadius: 6,
                      backgroundColor: "#0E0E10",
                      padding: "9px 12px",
                      fontFamily: "JetBrains Mono",
                      fontSize: 14,
                      color: "#FAFAFA",
                    }}
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid #1F1F23",
                paddingTop: 18,
                fontFamily: "JetBrains Mono",
                fontSize: 18,
                color: "#A1A1AA",
              }}
            >
              <div style={{ display: "flex" }}>by @{username}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ display: "flex" }}>▲ {Number(data.upvote_count || 0)}</div>
                <div style={{ display: "flex" }}>★ {Number(data.github_stars || 0)}</div>
                <div style={{ display: "flex" }}>/p/{slug}</div>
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
        title="Project Lyceum"
        subtitle="Verified open-source student builds"
      />,
      { ...size, fonts }
    );
  }
}
