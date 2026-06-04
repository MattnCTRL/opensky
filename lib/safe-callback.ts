/**
 * Only allow same-origin, path-relative redirect targets so a `callbackUrl`
 * query param can't be used for an open redirect (e.g. `//evil.com`).
 */
export function safeCallback(url: string | undefined, fallback = "/feed"): string {
  return url && url.startsWith("/") && !url.startsWith("//") ? url : fallback;
}
