import type { MatchOutput } from "./schemas";

/**
 * 基礎ミニ解説を、そのまま DM に貼れる一続きの文面にする。
 * UI とテストの両方から使うので、コンポーネントの外に出している。
 */
export function buildBasicsMessage(basics: MatchOutput["basics"]): string {
  if (basics.length === 0) return "";

  const body = basics.map((item) => `Q. ${item.q}\n→ ${item.a}`).join("\n\n");
  return [
    "あと、よく聞かれる疑問だけ先に答えとくね!",
    "",
    body,
    "",
    "他にも気になることあったら普通に聞いて〜",
  ].join("\n");
}

/** 空文字や空白だけの入力を「(未入力)」に落として、プロンプトの穴を塞ぐ。 */
export function orPlaceholder(value: string | null | undefined, placeholder = "(未入力)"): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : placeholder;
}

/** アバターに出す1文字。絵文字や空文字でも落ちないようにしている。 */
export function initial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  return [...trimmed][0] ?? "?";
}

/** 長すぎる生成結果で UI が崩れないよう、末尾を省略記号にして切り詰める。 */
export function clamp(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, Math.max(0, maxLength - 1))}…`;
}
