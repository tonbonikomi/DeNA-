import { DEGREE_FRIEND, DEGREE_MUTUAL, type Degree } from "@/lib/graph";

/**
 * 「この人になら聞ける」を一目で出すための行。
 *
 * 中身はすべてサーバー側で確定した事実(共通点の一致・共通の友達)で、
 * AI の推測は混ざらない。だからここは断定形で書いてよい。
 */
export function TrustBadges({
  traits,
  connection,
  degree,
}: {
  traits: string[];
  connection: string;
  degree: Degree;
}) {
  const connectionStyle =
    degree === DEGREE_FRIEND
      ? "bg-green text-white"
      : degree === DEGREE_MUTUAL
        ? "bg-green-pale text-green-dark"
        : "bg-line text-sub";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`chip ${connectionStyle}`}>{connection}</span>
      {traits.map((trait) => (
        <span key={trait} className="chip bg-yellow/25 text-ink">
          {trait}
        </span>
      ))}
      {traits.length === 0 && degree !== DEGREE_FRIEND && degree !== DEGREE_MUTUAL && (
        <span className="text-[11px] text-sub">
          共通点は見つかりませんでした
        </span>
      )}
    </div>
  );
}
