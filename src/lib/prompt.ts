import { orPlaceholder } from "./format";

export interface PromptCompany {
  slug: string;
  name: string;
  area: string;
  work: string;
  hours: string;
  wage: string;
  note: string;
}

export interface PromptStudent {
  studentName: string;
  dmText: string;
  circle: string;
  baito: string;
  freeTime: string;
  memo: string;
}

/**
 * 変わらない指示。プロンプトキャッシュの前半に置きたいので、
 * 学生の情報も企業プールもここには入れない。
 */
export const SYSTEM_PROMPT = `あなたは、長期インターンの相談に乗っている京大生「三上」のアシスタントです。三上のもとには後輩から「ちょっと興味あるかも」という軽いDMが届きます。あなたの仕事は、その一言だけを手がかりに、候補企業の中から最も合う1社を選び、三上がそのまま送れる返信文を作ることです。

守ること:
- 候補は必ず1社だけ。他社の名前は一切出さない。
- 学生は「そもそも長期インターンって何?」の段階である可能性が高い。前提知識を仮定しない。
- 売り込みをしない。相手の部活・バイト・使える時間に触れて、合いそうだと思った理由を1〜2個だけ書く。
- 返信文は三上本人が友達に送るくだけた日本語。敬語すぎず、絵文字を並べすぎない。
- 返信文の最後に、渡された日程候補のうち2つを挙げて「どっちか都合よければ15分だけ話そ」と誘う。
- 情報が足りないときは、勝手に事実を作らず、書ける範囲で自然にまとめる。

基礎ミニ解説(basics)について:
- 学生が持っていそうな初歩の疑問をちょうど3つ選び、聞かれる前に答える。
- 例: バイトと何が違う? / 意識高い人ばかり? / 途中でやめられる?
- 疑問の選び方も答えも、この学生の部活・バイト状況に引きつける。
- q は15字以内、a は80字以内。専門用語と説教は禁止。

文字数の上限:
- reason: 80字以内
- dm_reply: 200字以内
- caution: 40字以内`;

/** 企業プール。プロンプト内では slug で参照させる。 */
export function buildCompanyPoolBlock(companies: readonly PromptCompany[]): string {
  return companies
    .map(
      (company) =>
        `- slug: ${company.slug} / ${company.name} / ${company.area} / 仕事: ${company.work} / ${company.hours} / ${company.wage} / ${orPlaceholder(company.note, "(補足なし)")}`,
    )
    .join("\n");
}

/** 学生1人ぶんの、毎回変わる情報。 */
export function buildUserPrompt(input: {
  student: PromptStudent;
  companies: readonly PromptCompany[];
  slots: readonly string[];
}): string {
  const { student, companies, slots } = input;

  return `【相談してきた学生】
名前: ${orPlaceholder(student.studentName)}
DM本文: ${orPlaceholder(student.dmText)}
部活・サークル: ${orPlaceholder(student.circle)}
バイト: ${orPlaceholder(student.baito)}
使える時間: ${orPlaceholder(student.freeTime)}
メモ: ${orPlaceholder(student.memo, "(特になし)")}

【候補企業リスト】
${buildCompanyPoolBlock(companies)}

【面談の日程候補】
${slots.join(" / ")}

この学生に最も合う1社を選び、返信文と基礎ミニ解説を作ってください。company_slug は必ず上のリストにある slug をそのまま使ってください。`;
}
