import type { NextConfig } from "next";

const apiOrigin =
  process.env.INTERNAL_API_ORIGIN ??
  process.env.API_ORIGIN ??
  process.env.NEXT_PUBLIC_API_ORIGIN ??
  "http://127.0.0.1:4000";

function normalizeAllowedOrigin(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  try {
    return new URL(trimmed).host;
  } catch {
    return trimmed.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
}

const allowedDevOrigins = Array.from(
  new Set(
    [
      "localhost",
      "127.0.0.1",
      "0.0.0.0",
      "coredeskafrica.cloud",
      "www.coredeskafrica.cloud",
      "game.coredeskafrica.cloud",
      "gameapi.coredeskafrica.cloud",
      "198.41.192.37",
      process.env.TUNNEL_PUBLIC_URL ?? "",
      process.env.NEXT_PUBLIC_TUNNEL_URL ?? "",
      ...((process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)),
    ]
      .map(normalizeAllowedOrigin)
      .filter(Boolean),
  ),
);

const nextConfig: NextConfig = {
  allowedDevOrigins,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
