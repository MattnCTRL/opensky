import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";
import { BRAND_SKY_GRADIENT, logoDataUri } from "@/lib/logo";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = siteConfig.name;

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 96,
          background: BRAND_SKY_GRADIENT,
          color: "#ffffff",
          fontFamily: "serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 28,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.85)",
            fontFamily: "sans-serif",
          }}
        >
          <img src={logoDataUri("#ffffff", 5)} width={44} height={44} alt="" />
          {`@${siteConfig.handle}`}
        </div>

        <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
          <div
            style={{
              fontSize: 132,
              fontWeight: 500,
              letterSpacing: -3,
              lineHeight: 1,
              maxWidth: 1000,
            }}
          >
            {siteConfig.name}
          </div>
        </div>

        <div
          style={{
            fontSize: 34,
            color: "rgba(255,255,255,0.9)",
            fontFamily: "sans-serif",
            maxWidth: 900,
            lineHeight: 1.3,
          }}
        >
          {siteConfig.tagline}
        </div>
      </div>
    ),
    size,
  );
}
