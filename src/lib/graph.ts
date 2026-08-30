/**
 * 友達グラフ。「信頼できる人に聞きたい」を、共通の友達の数で裏づけるための層。
 *
 * すべて純粋関数にしてあるのは、つながりの判定がプロダクトの核心で、
 * DB を立てずにテストで固定したいから。
 */

/** 直接の友達。 */
export const DEGREE_FRIEND = 0;
/** 友達の友達。共通の友達が1人以上いる。 */
export const DEGREE_MUTUAL = 1;
/** つながりが見つからない。 */
export const DEGREE_NONE = 2;

export type Degree = typeof DEGREE_FRIEND | typeof DEGREE_MUTUAL | typeof DEGREE_NONE;

export interface Edge {
  aId: string;
  bId: string;
}

export interface Connection {
  degree: Degree;
  /** 共通の友達の Person ID。degree が 1 のときだけ入る。 */
  mutualIds: string[];
}

/**
 * 名前を突き合わせ用のキーに落とす。
 *
 * 学生が手で打つ名前なので「田中 　ゆうき」「田中ゆうき」を同じ人として
 * 扱いたい。空白(全角・半角)と記号だけを落とし、表記そのものは残す。
 * 同姓同名は同一人物として扱う割り切りで、プロトタイプの範囲では実害がない。
 */
export function normalizePersonKey(name: string): string {
  return name
    .normalize("NFKC")
    .replace(/[\s　]+/g, "")
    .replace(/[.,、。・･]/g, "")
    .toLowerCase();
}

/**
 * カンマ・読点・改行区切りの自由入力を、名前の配列にする。
 * 重複と空要素は落とす。順序は入力どおり。
 */
export function parseNameList(raw: string, limit = 20): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const part of raw.split(/[,、\n\r]+/)) {
    const name = part.trim();
    if (!name) continue;
    const key = normalizePersonKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length >= limit) break;
  }

  return names;
}

/** 無向グラフの隣接表を作る。自己ループは無視する。 */
export function buildAdjacency(edges: readonly Edge[]): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>();

  const link = (from: string, to: string) => {
    const set = adjacency.get(from);
    if (set) set.add(to);
    else adjacency.set(from, new Set([to]));
  };

  for (const { aId, bId } of edges) {
    if (!aId || !bId || aId === bId) continue;
    link(aId, bId);
    link(bId, aId);
  }

  return adjacency;
}

/**
 * 2人のつながりを求める。
 *
 * 距離3以上は「つながりなし」として切り捨てる。友達の友達までしか
 * 「信頼できる」とは言えないし、それ以上たどると口コミではなくなる。
 */
export function connectionBetween(
  adjacency: ReadonlyMap<string, ReadonlySet<string>>,
  fromId: string,
  toId: string,
): Connection {
  if (!fromId || !toId || fromId === toId) {
    return { degree: DEGREE_NONE, mutualIds: [] };
  }

  const near = adjacency.get(fromId);
  if (!near) return { degree: DEGREE_NONE, mutualIds: [] };

  if (near.has(toId)) return { degree: DEGREE_FRIEND, mutualIds: [] };

  const far = adjacency.get(toId);
  if (!far) return { degree: DEGREE_NONE, mutualIds: [] };

  const mutualIds: string[] = [];
  // 小さいほうを回すと、片方だけ友達が多い場合の走査量が減る。
  const [small, large] = near.size <= far.size ? [near, far] : [far, near];
  for (const id of small) {
    if (large.has(id)) mutualIds.push(id);
  }

  return mutualIds.length > 0
    ? { degree: DEGREE_MUTUAL, mutualIds }
    : { degree: DEGREE_NONE, mutualIds: [] };
}

/** 画面と DM 下書きに出す、つながりの一言。 */
export function connectionLabel(degree: Degree, mutualNames: readonly string[]): string {
  if (degree === DEGREE_FRIEND) return "直接の友達";
  if (degree === DEGREE_MUTUAL) {
    if (mutualNames.length === 0) return "共通の友達あり";
    const head = mutualNames.slice(0, 2).join("・");
    return mutualNames.length > 2
      ? `${head} ほか${mutualNames.length - 2}人が共通の友達`
      : `${head}さんが共通の友達`;
  }
  return "直接のつながりはなし";
}
