import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The Anthropic SDK is server-only; keep it out of any client bundle.
  serverExternalPackages: ["@anthropic-ai/sdk", "@prisma/client"],
};

export default nextConfig;
