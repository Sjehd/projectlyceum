import { ImageResponse } from "next/og";
import {
  LyceumOgMark,
  loadOgFonts,
} from "@/lib/og/shared";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Project Lyceum — Start Before You’re Ready.";

export default async function OpenGraphImage() {
  const fonts = await loadOgFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#0A0A0B",
          color: "#FAFAFA",
          padding: "52px",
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
            position: "absolute",
            left: 24,
            top: 24,
            right: 24,
            height: "140px",
            background:
              "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(250,250,250,0.07), transparent 75%)",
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
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
              }}
            >
              <LyceumOgMark size={54} />
              <div
                style={{
                  display: "flex",
                  fontFamily: "Cinzel",
                  fontSize: "24px",
                  letterSpacing: "5px",
                }}
              >
                PROJECT LYCEUM
              </div>
            </div>
            <div
              style={{
                display: "flex",
                border: "1px solid #1F1F23",
                borderRadius: "999px",
                padding: "9px 16px",
                fontFamily: "Inter",
                fontSize: "14px",
                letterSpacing: "2px",
                color: "#A1A1AA",
              }}
            >
              OPEN-SOURCE ARCHIVE · SRI LANKA
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              paddingBottom: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                maxWidth: "980px",
                fontFamily: "Cinzel",
                fontSize: "66px",
                lineHeight: "1.04",
                letterSpacing: "-1px",
              }}
            >
              Start Before You’re Ready.
            </div>
            <div
              style={{
                display: "flex",
                maxWidth: "900px",
                fontFamily: "Inter",
                fontSize: "26px",
                lineHeight: "1.38",
                color: "#A1A1AA",
              }}
            >
              A permanent, curated showcase for Sri Lankan university builders
              and independent makers.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid #1F1F23",
              paddingTop: "18px",
              fontFamily: "Inter",
              fontSize: "16px",
              color: "#A1A1AA",
            }}
          >
            <div style={{ display: "flex" }}>
              UCSC · UoM · UoP · SLIIT · IIT · NSBM · INDEPENDENT
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                fontFamily: "JetBrains Mono",
              }}
            >
              <div style={{ display: "flex" }}>projectlyceum</div>
              <div style={{ display: "flex", color: "#FAFAFA" }}>AGPL-3.0</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
