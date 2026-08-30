/** 空文字や空白だけの入力を「(未入力)」に落として、プロンプトの穴を塞ぐ。 */
export function orPlaceholder(
  value: string | null | undefined,
  placeholder = "(未入力)",
): string {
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

/**
 * 質問案を、申し込み文の下に足せる一続きの文面にする。
 * UI とテストの両方から使うので、コンポーネントの外に出している。
 */
export function buildQuestionsMessage(questions: readonly string[]): string {
  const items = questions.map((q) => q.trim()).filter(Boolean);
  if (items.length === 0) return "";

  return [
    "聞きたいのはこのあたりです!",
    ...items.map((q) => `・${q}`),
  ].join("\n");
}

/** 共通点バッジと、つながりの一言を1行にまとめる。 */
export function buildTrustLine(
  traits: readonly string[],
  connection: string,
): string {
  const parts = [...traits, connection].map((p) => p.trim()).filter(Boolean);
  return parts.join(" / ");
}
