/** 空文字や空白だけの入力を「(未入力)」に落として、表示の穴を塞ぐ。 */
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

/** 長すぎる入力で UI が崩れないよう、末尾を省略記号にして切り詰める。 */
export function clamp(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, Math.max(0, maxLength - 1))}…`;
}

/** 共通点バッジと、つながりの一言を1行にまとめる。 */
export function buildTrustLine(
  traits: readonly string[],
  connection: string,
): string {
  const parts = [...traits, connection].map((part) => part.trim()).filter(Boolean);
  return parts.join(" / ");
}

export interface DraftInput {
  juniorName: string;
  senpaiName: string;
  /** サーバー側で確定した共通点。空なら触れない。 */
  traits: readonly string[];
  /** 共通の友達の名前。空なら触れない。 */
  mutuals: readonly string[];
  /** 直接の友達かどうか。 */
  isFriend: boolean;
  /** 先輩が「話せること」として出しているもの。 */
  canTell: string;
  wantToKnow: string;
  /** 先輩の「お願い」に返せること。空なら書かない。 */
  giveBack: string;
}

/**
 * 申し込み文の下書き。
 *
 * 事実だけを差し込むテンプレート。共通の友達がいないのに「〇〇さんの紹介で」と
 * 書いてしまうと、送った後輩が気まずくなる。触れられる材料が無い行は落とす。
 */
export function buildApplicationDraft(input: DraftInput): string {
  const lines: string[] = [
    `${input.senpaiName}さん、はじめまして!${input.juniorName}です。`,
  ];

  const intro = introLine(input);
  if (intro) lines.push(intro);

  if (input.canTell.trim()) {
    lines.push(
      `${input.senpaiName}さんの「${input.canTell.trim()}」がちょうど知りたいところで、15分だけ話を聞かせてもらえませんか?`,
    );
  } else {
    lines.push("15分だけ話を聞かせてもらえませんか?");
  }

  if (input.wantToKnow.trim()) {
    lines.push("", "聞きたいのはこのあたりです。", input.wantToKnow.trim());
  }

  if (input.giveBack.trim()) {
    lines.push("", `かわりに、${input.giveBack.trim()}。`);
  }

  return lines.join("\n");
}

/** 名乗ったあとの1行。つながり → 共通点 の順で、強い材料を1つだけ使う。 */
function introLine(input: DraftInput): string {
  if (input.isFriend) {
    return "前に少し話したことがあると思うのですが、あらためて連絡しました。";
  }

  const mutuals = input.mutuals.filter((name) => name.trim());
  if (mutuals.length > 0) {
    return `${mutuals.slice(0, 2).join("・")}さんとつながっていて、そこから見つけました。`;
  }

  const traits = input.traits.filter((trait) => trait.trim());
  if (traits.length > 0) {
    return `${traits.slice(0, 2).join("・")}で、勝手に近さを感じて連絡しました。`;
  }

  return "";
}
