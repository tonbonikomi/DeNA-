import { randomBytes } from "node:crypto";

/**
 * ログインの代わりに使う秘密のキー。
 *
 * 後輩も先輩も、アカウントを作らせた時点で離脱する。URL を知っている人だけが
 * 開ける、という強さで足りる範囲の情報しか置かない設計にしている。
 * 16 バイト = 128 ビットあるので総当たりは現実的でない。
 */
export function createToken(): string {
  return randomBytes(16).toString("hex");
}
