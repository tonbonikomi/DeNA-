import type { SenpaiListItemDTO } from "./dto";
import { DEGREE_NONE } from "./graph";
import { closenessScore } from "./rank";
import type { SenpaiQuery } from "./schemas";

/**
 * 一覧の絞り込みと並び替え。
 *
 * DB を触らない純粋関数にしてあるのは、「近い順」の定義がこのサービスの
 * 中心だから。順位が変わったことをテストで捕まえられるようにしている。
 */

/** 検索の突き合わせ用。全角/半角と大小文字の揺れだけを潰す。 */
function normalize(value: string): string {
  return value.normalize("NFKC").toLowerCase();
}

/** カード上に出ている文字なら、どれで検索してもヒットしてほしい。 */
function haystack(item: SenpaiListItemDTO): string {
  const { senpai } = item;
  return normalize(
    [
      senpai.name,
      senpai.university,
      senpai.faculty,
      senpai.grade,
      senpai.circle,
      senpai.baito,
      senpai.role,
      senpai.headline,
      senpai.canTell,
      senpai.wantBack,
      senpai.company.name,
      senpai.company.industry,
      senpai.company.area,
      senpai.company.work,
      ...item.traits,
    ].join(" "),
  );
}

/** 共通点か、つながりが1つでもある先輩か。 */
export function isClose(item: SenpaiListItemDTO): boolean {
  return item.traits.length > 0 || item.degree !== DEGREE_NONE;
}

/**
 * 一覧を組み立てる。
 *
 * `items` は新しく登録された順で渡すこと。`sort: "newest"` はその順を
 * そのまま使い、`sort: "closeness"` は同点のときの並びとして使う
 * (JavaScript の sort は安定なので、同点は元の順序が保たれる)。
 */
export function buildSenpaiList(
  items: readonly SenpaiListItemDTO[],
  query: SenpaiQuery,
): SenpaiListItemDTO[] {
  const keyword = normalize(query.q.trim());

  const scored = items.map((item) => ({
    ...item,
    score: closenessScore({
      degree: item.degree,
      mutualCount: item.mutuals.length,
      traitCount: item.traits.length,
    }),
  }));

  const filtered = scored.filter((item) => {
    if (keyword && !haystack(item).includes(keyword)) return false;
    if (query.industry && item.senpai.company.industry !== query.industry) {
      return false;
    }
    if (query.companyId && item.senpai.company.id !== query.companyId) {
      return false;
    }
    if (query.closeOnly && !isClose(item)) return false;
    return true;
  });

  if (query.sort === "newest") return filtered;
  return filtered.sort((a, b) => b.score - a.score);
}

/** 絞り込みの選択肢。いま一覧に出せる先輩から作るので、空振りする項目が出ない。 */
export function industriesOf(items: readonly SenpaiListItemDTO[]): string[] {
  const seen = new Set<string>();
  for (const item of items) {
    const industry = item.senpai.company.industry.trim();
    if (industry) seen.add(industry);
  }
  return [...seen].sort((a, b) => a.localeCompare(b, "ja"));
}
