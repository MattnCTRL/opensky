/**
 * Returns a user-provided URL only if it's a safe external http(s) link,
 * otherwise null. Blocks `javascript:`, `data:`, etc. Used on both save and
 * render so a stored link can never become an injection vector.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
