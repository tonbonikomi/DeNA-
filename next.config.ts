import type { NextConfig } from "next";

/**
 * GitHub Pages 向けのビルドでは STATIC_EXPORT=1 を立てる。
 *
 * サーバーが無いので `src/app` は使えない。CI が `static-demo/app` を
 * 置き換えたうえでこのモードでビルドする(.github/workflows/pages.yml)。
 * `BASE_PATH` はプロジェクトページのサブパス(例: /DeNA-)。
 */
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Prisma と pg はサーバー専用。クライアントバンドルに引きずり込まない。
  serverExternalPackages: ["@prisma/client", "pg"],
  ...(isStaticExport
    ? {
        output: "export" as const,
        basePath: basePath || undefined,
        // 静的ホスティングは /path を /path/index.html として配りたい。
        trailingSlash: true,
        // 画像最適化はサーバーが要るので切る。
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
