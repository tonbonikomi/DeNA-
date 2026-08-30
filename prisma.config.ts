import path from "node:path";

import { defineConfig } from "prisma/config";

// Prisma 7 は .env を自動で読まない。Vercel のように環境変数が
// プラットフォーム側から入る場所ではファイルが無いので、失敗しても進む。
try {
  process.loadEnvFile(path.join(process.cwd(), ".env"));
} catch {
  // .env が無い場合は、すでに環境変数が入っている前提で続ける。
}

/**
 * Prisma 7 の設定。接続 URL はスキーマからここに移った。
 * `prisma migrate` / `db push` / `db seed` がこのファイルを読む。
 */
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  datasource: {
    // マイグレーションは直結URLを優先する。Neon などのプーラー経由だと
    // DDL とアドバイザリロックが通らず `migrate deploy` が失敗することがある。
    // 既定値は置かない。未設定のまま別の DB を触ってしまうと、
    // 「動いているのに本番と別物」という一番たちの悪い状態になる。
    url: process.env.DIRECT_DATABASE_URL?.trim() || process.env.DATABASE_URL || "",
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
