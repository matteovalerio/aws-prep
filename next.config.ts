import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // With two root layouts, only app/global-not-found.tsx can answer unknown addresses.
    globalNotFound: true,
  },
};

export default nextConfig;
