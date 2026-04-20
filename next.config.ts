import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  turbopack: {
    root: "/Users/edwardabramov/Documents/Antigravity/Dambl/projects/nule-preview",
  },
};

export default nextConfig;
