import { z } from "zod";

/** 相談のステータス。運用上の並び順どおりに定義している。 */
export const CONSULTATION_STATUSES = [
  "NEW",
  "MATCHED",
  "SENT",
  "MEETING",
  "CLOSED",
] as const;

export type ConsultationStatus = (typeof CONSULTATION_STATUSES)[number];

export const STATUS_LABELS: Record<ConsultationStatus, string> = {
  NEW: "未対応",
  MATCHED: "候補あり",
  SENT: "送信済み",
  MEETING: "面談待ち",
  CLOSED: "完了",
};

export const statusSchema = z.enum(CONSULTATION_STATUSES, {
  error: "ステータスの値が不正です",
});

/** 相談役が手で書き換える自由入力の共通上限。DM をまるごと貼れる程度に。 */
const shortText = z.string().trim().max(200);
const longText = z.string().trim().max(2000);

/**
 * 相談の全フィールド。既定値を持たせていないのが要点で、
 * これを `.partial()` した PATCH は「本当に空のボディ」を空として弾ける。
 */
const consultationFields = {
  studentName: z
    .string()
    .trim()
    .min(1, "名前を入れてください")
    .max(40, "名前が長すぎます"),
  studentMeta: shortText,
  dmText: longText,
  circle: shortText,
  baito: shortText,
  freeTime: shortText,
  memo: longText,
};

/** 新規作成。名前以外は省略でき、空文字で埋まる。 */
export const consultationInputSchema = z.object({
  ...consultationFields,
  studentMeta: consultationFields.studentMeta.default(""),
  dmText: consultationFields.dmText.default(""),
  circle: consultationFields.circle.default(""),
  baito: consultationFields.baito.default(""),
  freeTime: consultationFields.freeTime.default(""),
  memo: consultationFields.memo.default(""),
});

export type ConsultationInput = z.infer<typeof consultationInputSchema>;

/** PATCH は部分更新。ステータスだけを送ることもできる。 */
export const consultationPatchSchema = z
  .object(consultationFields)
  .partial()
  .extend({ status: statusSchema.optional() })
  .refine((value) => Object.keys(value).length > 0, {
    message: "更新する項目がありません",
  });

const companyFields = {
  slug: z
    .string()
    .trim()
    .min(1, "slug を入れてください")
    .max(40)
    .regex(/^[a-z0-9][a-z0-9-]*$/, "slug は英小文字・数字・ハイフンのみ"),
  name: z.string().trim().min(1, "会社名を入れてください").max(60),
  area: shortText.min(1, "勤務地を入れてください"),
  work: shortText.min(1, "仕事内容を入れてください"),
  hours: shortText.min(1, "稼働時間を入れてください"),
  wage: shortText.min(1, "時給を入れてください"),
  note: shortText,
  active: z.boolean(),
};

export const companyInputSchema = z.object({
  ...companyFields,
  note: companyFields.note.default(""),
  active: companyFields.active.default(true),
});

export type CompanyInput = z.infer<typeof companyInputSchema>;

export const companyPatchSchema = z
  .object(companyFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "更新する項目がありません",
  });

/**
 * AI に生成させる構造。これがそのまま structured output のスキーマになる。
 *
 * 文字数の上限はプロンプトでも指示しているが、破られたときに UI が崩れないよう
 * スキーマ側でも押さえている(超過分はサーバー側で切り詰める)。
 */
export const matchBasicSchema = z.object({
  q: z.string().describe("学生が持っていそうな初歩の疑問。15字以内"),
  a: z.string().describe("その答え。80字以内のくだけた文"),
});

export const matchOutputSchema = z.object({
  company_slug: z.string().describe("選んだ企業の slug。候補リストの中から1つだけ"),
  reason: z.string().describe("相談役が確認する用の選定理由。80字以内"),
  dm_reply: z.string().describe("そのまま送れる DM 返信文。200字以内"),
  caution: z.string().describe("紹介時に一つだけ気をつけること。40字以内"),
  basics: z.array(matchBasicSchema).describe("先回りする基礎ミニ解説。ちょうど3つ"),
});

export type MatchOutput = z.infer<typeof matchOutputSchema>;
