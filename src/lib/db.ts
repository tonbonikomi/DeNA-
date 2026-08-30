import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma クライアントのシングルトン。
 *
 * Next.js は開発中にモジュールをホットリロードするため、素直に new すると
 * 編集のたびに接続が増え続ける。globalThis に載せて使い回す。
 *
 * Prisma 7 から接続はドライバアダプタ経由。別の DB に移すときは、
 * ここのアダプタと prisma/schema.prisma の provider を差し替える。
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * 接続 URL。無いまま起動すると、ページを開くたびに読みにくい例外が出るので、
 * 何を設定すればいいかが分かる文言でここで止める。
 */
export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL が設定されていません。.env に PostgreSQL の接続URLを入れてください。",
    );
  }
  return url;
}

function createClient(): PrismaClient {
  const client = new PrismaClient({
    // サーバーレスでは1リクエストごとに関数が起き直るので、接続を溜め込まない。
    // Neon の場合は接続URL側でプーラー(-pooler)を指すこと。
    adapter: new PrismaPg({ connectionString: getDatabaseUrl(), max: 5 }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  return client;
}

/**
 * 実際に使われるまで接続を作らない。
 *
 * モジュールの読み込み時に new すると、DATABASE_URL が無い環境
 * (テストや、環境変数を入れ忘れた本番の初回デプロイ)で import そのものが
 * 落ち、原因の分からない 500 になる。最初のクエリまで遅らせておけば、
 * 設定漏れは errorResponse を通った読めるメッセージとして出る。
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property, receiver) {
    const client = globalForPrisma.prisma ?? createClient();
    return Reflect.get(client, property, receiver);
  },
});

/**
 * まだマイグレーションを流していない状態か。
 *
 * Prisma のエラーコードだけを見る(クラスを import すると、生成物の場所に
 * 依存してクライアント側のバンドルにまで引きずられるため)。
 *   P1003 … データベースが無い
 *   P2021 … テーブルが無い
 *   P2022 … カラムが無い(スキーマ変更後に流し忘れ)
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
