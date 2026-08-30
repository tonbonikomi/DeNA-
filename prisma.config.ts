import path from "node:path";

import { defineConfig } from "prisma/config";

/**
 * Prisma 7 の設定。接続 URL はスキーマからここに移った。
 * `prisma migrate` / `db push` / `db seed` がこのファイルを読む。
 */
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
