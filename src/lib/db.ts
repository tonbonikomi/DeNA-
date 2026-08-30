import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma クライアントのシングルトン。
 *
 * Next.js は開発中にモジュールをホットリロードするため、素直に new すると
 * 編集のたびに接続が増え続ける。globalThis に載せて使い回す。
 *
 * Prisma 7 から接続はドライバアダプタ経由。別の DB に移すときは、ここの
 * アダプタと prisma/schema.prisma の provider を差し替える。
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * まだ `npm run setup` を実行していない状態か。
 *
 * Prisma のエラーコードだけを見る(クラスを import すると、生成物の場所に
 * 依存してクライアント側のバンドルにまで引きずられるため)。
 *   P1003 … データベースファイルが無い
 *   P2021 … テーブルが無い
 *   P2022 … カラムが無い(スキーマ変更後に db push し忘れ)
 */
export function isDatabaseNotReady(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  const { code } = error as { code: unknown };
  return code === "P1003" || code === "P2021" || code === "P2022";
}

/**
 * セットアップ漏れだけを `null` に変換して返す。
 *
 * ページ側で try/catch を書くと JSX の構築がその中に入り、React の
 * エラー境界と紛らわしくなる。取得の失敗はここで畳んでおき、
 * ページは「null なら案内を出す」だけにする。
 */
export async function loadOrNullIfNotSetUp<T>(
  load: () => Promise<T>,
): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    if (isDatabaseNotReady(error)) return null;
    throw error;
  }
}
