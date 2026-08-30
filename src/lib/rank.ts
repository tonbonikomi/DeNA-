import { DEGREE_FRIEND, DEGREE_MUTUAL, type Degree } from "./graph";

/**
 * 一覧の並び順。
 *
 * 「自分と属性の近い、信頼できる人に聞きたい」という動機を、
 * サーバー側で数えられる事実だけで表現する。AI に順位を決めさせない：
 * 並びの理由を後輩に説明できないランキングは、結局また選べなくなるため。
 */

/** 直接の友達。ここが一番強い。 */
const FRIEND_POINTS = 100;
/** 友達の友達。共通の友達がいれば頼める、という前提。 */
const MUTUAL_POINTS = 50;
/** 共通の友達1人あたりの上乗せ。多いほど頼みやすい。 */
const PER_MUTUAL_POINTS = 5;
/** 共通の友達の人数で稼げる上限。人数だけで属性を追い越さないように抑える。 */
const MUTUAL_BONUS_CAP = 20;
/** 共通点1つあたり。 */
const PER_TRAIT_POINTS = 10;

export interface RankInput {
  degree: Degree;
  mutualCount: number;
  traitCount: number;
}

/** 数字が大きいほど「近い」。同点なら呼び出し側の安定ソートに任せる。 */
export function closenessScore({
  degree,
  mutualCount,
  traitCount,
}: RankInput): number {
  let score = traitCount * PER_TRAIT_POINTS;

  if (degree === DEGREE_FRIEND) {
    score += FRIEND_POINTS;
  } else if (degree === DEGREE_MUTUAL) {
    score += MUTUAL_POINTS;
    score += Math.min(mutualCount * PER_MUTUAL_POINTS, MUTUAL_BONUS_CAP);
  }

  return score;
}

/** 一覧の並び順。ユーザーが選べる分だけ用意する。 */
export const SORT_KEYS = ["closeness", "newest"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  closeness: "自分に近い順",
  newest: "新しく登録された順",
};

export function isSortKey(value: string): value is SortKey {
  return (SORT_KEYS as readonly string[]).includes(value);
}
