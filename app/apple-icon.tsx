import { ImageResponse } from "next/og";
import { BRAND_SKY_GRADIENT, logoDataUri } from "@/lib/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BRAND_SKY_GRADIENT,
        }}
      >
        <img
          src={logoDataUri("#fafafa", 5)}
          width={118}
          height={118}
          alt=""
        />
      </div>
    ),
    size,
  );
}
