import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Prisma と pg はサーバー専用。クライアントバンドルに引きずり込まない。
  serverExternalPackages: ["@prisma/client", "pg"],
};

export default nextConfig;
