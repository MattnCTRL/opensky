/**
 * Open Sky Journey — brand mark.
 *
 * A rising sun (semicircle) sitting on a horizon line, flanked by two short
 * rays. Stroke-based so it scales cleanly from a 16px favicon to an OG image.
 *
 * Two consumers share this geometry:
 *   - <Logo /> (React, in-app)
 *   - inlineLogoSvg() (raw markup for next/og `<img>` data URIs)
 */

export const LOGO_VIEWBOX = "0 0 64 64";

/**
 * Returns the inner SVG children as a string (no <svg> wrapper).
 * Used by both the React component and inline serialization.
 */
export function logoChildrenMarkup(): string {
  return [
    // horizon
    '<line x1="8" y1="44" x2="56" y2="44"/>',
    // rising sun (upper semicircle resting on horizon)
    '<path d="M18 44 a 14 14 0 0 1 28 0"/>',
    // top ray
    '<line x1="32" y1="20" x2="32" y2="13"/>',
    // left ray
    '<line x1="14" y1="32" x2="9" y2="27"/>',
    // right ray
    '<line x1="50" y1="32" x2="55" y2="27"/>',
  ].join("");
}

/** Full standalone SVG markup with a fixed color. */
export function inlineLogoSvg(opts: {
  color?: string;
  strokeWidth?: number;
}): string {
  const { color = "#0a0a0a", strokeWidth = 5 } = opts;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" ` +
    `fill="none" stroke="${color}" stroke-width="${strokeWidth}" ` +
    `stroke-linecap="round" stroke-linejoin="round">` +
    logoChildrenMarkup() +
    `</svg>`
  );
}

/** SVG markup with a CSS prefers-color-scheme media query — for the favicon. */
export function adaptiveLogoSvg(): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" ` +
    `fill="none" stroke="currentColor" stroke-width="5" ` +
    `stroke-linecap="round" stroke-linejoin="round" color="#0a0a0a">` +
    `<style>@media (prefers-color-scheme: dark){svg{color:#fafafa}}</style>` +
    logoChildrenMarkup() +
    `</svg>`
  );
}

/** Returns a base64-encoded data URI for the logo — usable in <img src=...>. */
export function logoDataUri(color = "#0a0a0a", strokeWidth = 5): string {
  const svg = inlineLogoSvg({ color, strokeWidth });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Brand sky gradient — used in OG image + apple-icon backgrounds. */
export const BRAND_SKY_GRADIENT =
  "radial-gradient(ellipse 85% 55% at 50% 110%, #ffd9a8 0%, #ffb098 14%, #e69ab8 28%, #a989cf 44%, #5d7fc4 62%, #2b3f73 82%, #14213d 100%)";

/** Brand colors — single source of truth. */
export const BRAND = {
  ink: "#0a0a0a",
  paper: "#fafafa",
  sky: "#2b3f73",
  dusk: "#14213d",
  dawn: "#ffb098",
  ember: "#ef8b6e",
  haze: "#a989cf",
} as const;
