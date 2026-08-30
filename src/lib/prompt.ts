import { orPlaceholder } from "./format";

export interface PromptSenpai {
  slug: string;
  name: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  companyName: string;
  companyArea: string;
  role: string;
  since: string;
  weeklyHours: string;
  selection: string;
  headline: string;
  canTell: string;
  wantBack: string;
}

export interface PromptJunior {
  studentName: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  freeTime: string;
  wantToKnow: string;
  memo: string;
}

/** 先輩1人ぶんの、サーバー側で算出済みの「近さ」。AI に作らせない。 */
export interface PromptTrust {
  slug: string;
  traits: readonly string[];
  connection: string;
}

/**
 * 変わらない指示。プロンプトキャッシュの前半に置きたいので、
 * 後輩の情報も、後輩ごとに変わる共通点もここには入れない。
 */
export const SYSTEM_PROMPT = `あなたは「ひとことインターン」のマッチング担当です。長期インターンに少し興味を持った学生(後輩)に対して、実際にインターンをしている先輩の中から、話を聞く相手を選びます。

このサービスが存在する理由:
- ネットのインターン情報は量が多すぎて、学生は重みづけができず選べない。だから候補を減らすことが価値であって、増やすことは価値ではない。
- 学生が本当に欲しいのは「自分と属性の近い、信頼できる人の実体験」。企業の説明ではない。
- だから選ぶ基準は、企業の魅力ではなく「この後輩がこの先輩になら聞けるか」。

守ること:
- 候補は最大3人。迷ったら減らす。1人で十分なら1人だけ返す。
- 渡された「共通点」と「つながり」は、サーバー側で確定した事実。ここに書かれていない共通点を推測して書かない。
- reason は後輩本人が読む文。その先輩を選んだ理由を、共通点か、聞きたいこととの噛み合いで説明する。企業の宣伝はしない。
- questions は「その先輩にこそ聞ける」質問にする。検索すれば分かること(事業内容・企業理念・平均年収)は入れない。選考が実際どうだったか、続けられている理由、しんどいところ、両立のしかた、といった本人しか知らない話に寄せる。
- dm_draft は後輩本人が先輩に送る文。くだけた日本語で、敬語すぎず、絵文字を並べすぎない。先輩の「お願い(かわりにお願いしたいこと)」が設定されているなら、それに一言だけ触れる。
- 先輩が受け付けていない人・リストにない人は絶対に出さない。
- 情報が足りないときは、勝手に事実を作らず、書ける範囲で自然にまとめる。

文字数の上限:
- reason: 80字以内
- questions: ちょうど3つ、各30字以内
- dm_draft: 150字以内
- caution: 40字以内`;

/**
 * 先輩プール。プロンプト内では slug で参照させる。
 * 後輩ごとに変わらないので、キャッシュできる前半に置ける。
 */
export function buildSenpaiPoolBlock(senpais: readonly PromptSenpai[]): string {
  return senpais
    .map((s) =>
      [
        `- slug: ${s.slug}`,
        `  名前: ${s.name}`,
        `  属性: ${orPlaceholder(s.university, "大学不明")} ${orPlaceholder(s.faculty, "学部不明")} ${orPlaceholder(s.grade, "学年不明")}`,
        `  サークル: ${orPlaceholder(s.circle)} / バイト: ${orPlaceholder(s.baito)}`,
        `  インターン先: ${s.companyName}(${orPlaceholder(s.companyArea, "勤務地不明")}) / ${orPlaceholder(s.role, "職種不明")}`,
        `  始めた時期: ${orPlaceholder(s.since)} / 稼働: ${orPlaceholder(s.weeklyHours)}`,
        `  選考の実際: ${orPlaceholder(s.selection, "(本人から聞けていない)")}`,
        `  一言: ${orPlaceholder(s.headline, "(なし)")}`,
        `  話せること: ${orPlaceholder(s.canTell)}`,
        `  かわりにお願いしたいこと: ${orPlaceholder(s.wantBack, "(特になし)")}`,
      ].join("\n"),
    )
    .join("\n");
}

/** 後輩と各先輩の近さ。サーバー側で確定済みの事実として渡す。 */
export function buildTrustBlock(trusts: readonly PromptTrust[]): string {
  if (trusts.length === 0) return "(該当なし)";
  return trusts
    .map(
      (t) =>
        `- ${t.slug}: 共通点 ${t.traits.length > 0 ? t.traits.join("・") : "なし"} / つながり ${t.connection}`,
    )
    .join("\n");
}

/** 後輩1人ぶんの、毎回変わる情報。 */
export function buildUserPrompt(input: {
  junior: PromptJunior;
  trusts: readonly PromptTrust[];
  slots: readonly string[];
}): string {
  const { junior, trusts, slots } = input;

  return `【相談してきた後輩】
名前: ${orPlaceholder(junior.studentName)}
属性: ${orPlaceholder(junior.university, "大学不明")} ${orPlaceholder(junior.faculty, "学部不明")} ${orPlaceholder(junior.grade, "学年不明")}
サークル: ${orPlaceholder(junior.circle)}
バイト: ${orPlaceholder(junior.baito)}
使える時間: ${orPlaceholder(junior.freeTime)}
聞きたいこと: ${orPlaceholder(junior.wantToKnow)}
メモ: ${orPlaceholder(junior.memo, "(特になし)")}

【この後輩と各先輩の近さ(確定済みの事実)】
${buildTrustBlock(trusts)}

【面談の日程候補】
${slots.join(" / ")}

この後輩が話を聞く相手を、先輩プールから最大3人まで選んでください。senpai_slug は必ずプールにある slug をそのまま使ってください。近い人が1人しかいないなら1人だけで構いません。`;
}
