function toEmbedSrc(
  provider: "youtube" | "spotify" | "soundcloud" | "map" | "iframe",
  url: string,
): string | null {
  if (!url) return null;
  try {
    if (provider === "iframe") return url.startsWith("https://") ? url : null;

    if (provider === "youtube") {
      const u = new URL(url);
      const id =
        u.searchParams.get("v") ||
        u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (provider === "spotify") {
      const u = new URL(url);
      if (!u.hostname.includes("spotify.com")) return null;
      return `https://open.spotify.com/embed${u.pathname}`;
    }

    if (provider === "soundcloud") {
      return `https://w.soundcloud.com/player/?url=${encodeURIComponent(
        url,
      )}&color=%23ff4fd6`;
    }

    if (provider === "map") {
      return `https://maps.google.com/maps?q=${encodeURIComponent(
        url,
      )}&output=embed`;
    }
  } catch {
    return null;
  }
  return null;
}

export function Embed({
  provider,
  url,
}: {
  provider: "youtube" | "spotify" | "soundcloud" | "map" | "iframe";
  url: string;
}) {
  const src = toEmbedSrc(provider, url);
  if (!src) {
    return (
      <p className="text-sm text-white/50">
        Add a valid {provider} link to show this embed.
      </p>
    );
  }
  const aspect = provider === "spotify" ? "aspect-[3/1]" : "aspect-video";
  return (
    <div className={`${aspect} overflow-hidden rounded-lg`}>
      <iframe
        src={src}
        className="size-full"
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      />
    </div>
  );
}
