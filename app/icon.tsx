import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  const letter = siteConfig.name.charAt(0).toUpperCase() || "S";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          color: "#ffffff",
          fontSize: 320,
          fontWeight: 700,
          borderRadius: 96,
        }}
      >
        {letter}
      </div>
    ),
    size,
  );
}
