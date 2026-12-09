import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      // Google profile photos for commenter avatars.
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Legacy browsers auto-request /favicon.ico even when <link rel="icon">
  // points at the SVG. Rewrite to the SVG so the request returns 200.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon.svg" }];
  },
  // Retired pages; keep old bookmarks working.
  async redirects() {
    return [
      { source: "/home", destination: "/feed", permanent: false },
      { source: "/journey", destination: "/feed", permanent: false },
    ];
  },
};

export default nextConfig;
