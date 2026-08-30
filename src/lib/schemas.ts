import { z } from "zod";

/* ------------------------------------------------------------------ */
/* ステータス                                                           */
/* ------------------------------------------------------------------ */

/** 相談のステータス。運用上の並び順どおりに定義している。 */
export const CONSULTATION_STATUSES = [
  "NEW",
  "MATCHED",
  "APPLIED",
  "ACCEPTED",
  "MET",
  "CLOSED",
] as const;

export type ConsultationStatus = (typeof CONSULTATION_STATUSES)[number];

export const CONSULTATION_STATUS_LABELS: Record<ConsultationStatus, string> = {
  NEW: "未マッチ",
  MATCHED: "候補あり",
  APPLIED: "申し込み済み",
  ACCEPTED: "承認された",
  MET: "面談済み",
  CLOSED: "完了",
};

export const consultationStatusSchema = z.enum(CONSULTATION_STATUSES, {
  error: "ステータスの値が不正です",
});

/** 申し込みのステータス。 */
export const APPLICATION_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "DECLINED",
  "MET",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "返事待ち",
  ACCEPTED: "承認済み",
  DECLINED: "見送り",
  MET: "面談済み",
};

export const applicationStatusSchema = z.enum(APPLICATION_STATUSES, {
  error: "ステータスの値が不正です",
});

/* ------------------------------------------------------------------ */
/* 共通の入力ルール                                                     */
/* ------------------------------------------------------------------ */

const tinyText = z.string().trim().max(60);
const shortText = z.string().trim().max(200);
const longText = z.string().trim().max(2000);

const nameField = z
  .string()
  .trim()
  .min(1, "名前を入れてください")
  .max(40, "名前が長すぎます");

const slugField = z
  .string()
  .trim()
  .min(1, "slug を入れてください")
  .max(40)
  .regex(/^[a-z0-9][a-z0-9-]*$/, "slug は英小文字・数字・ハイフンのみ");

/** 秘密のキー。URL に載るので形だけは厳しく見る。 */
export const tokenSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]{16,64}$/, "リンクが正しくありません");

/* ------------------------------------------------------------------ */
/* 後輩の相談                                                           */
/* ------------------------------------------------------------------ */

/**
 * 相談の全フィールド。既定値を持たせていないのが要点で、
 * これを `.partial()` した PATCH は「本当に空のボディ」を空として弾ける。
 */
const consultationFields = {
  studentName: nameField,
  studentMeta: shortText,
  university: tinyText,
  faculty: tinyText,
  grade: tinyText,
  circle: shortText,
  baito: shortText,
  freeTime: shortText,
  /** ここだけ必須。何を聞きたいか決まっていない相談は、先輩の負担になる。 */
  wantToKnow: z
    .string()
    .trim()
    .min(1, "聞きたいことを1つは書いてください")
    .max(500, "聞きたいことが長すぎます"),
  memo: longText,
  /** 共通の友達をたどるための、友達の名前(カンマ区切りの自由入力)。 */
  friends: longText,
};

export const consultationInputSchema = z.object({
  ...consultationFields,
  studentMeta: consultationFields.studentMeta.default(""),
  university: consultationFields.university.default(""),
  faculty: consultationFields.faculty.default(""),
  grade: consultationFields.grade.default(""),
  circle: consultationFields.circle.default(""),
  baito: consultationFields.baito.default(""),
  freeTime: consultationFields.freeTime.default(""),
  memo: consultationFields.memo.default(""),
  friends: consultationFields.friends.default(""),
});

export type ConsultationInput = z.infer<typeof consultationInputSchema>;

/** PATCH は部分更新。ステータスだけを送ることもできる。 */
export const consultationPatchSchema = z
  .object(consultationFields)
  .partial()
  .extend({ status: consultationStatusSchema.optional() })
  .refine((value) => Object.keys(value).length > 0, {
    message: "更新する項目がありません",
  });

/* ------------------------------------------------------------------ */
/* 先輩プロフィール                                                     */
/* ------------------------------------------------------------------ */

const senpaiFields = {
  name: nameField,
  university: tinyText,
  faculty: tinyText,
  grade: tinyText,
  circle: shortText,
  baito: shortText,
  companyId: z.string().trim().min(1, "インターン先を選んでください"),
  role: shortText.min(1, "職種を入れてください"),
  since: tinyText,
  weeklyHours: tinyText,
  selection: shortText,
  headline: shortText,
  /** マッチャーの「お願い」ギブ側。ここが空だと申し込む理由が見えない。 */
  canTell: shortText.min(1, "話せることを1つは書いてください"),
  /** テイク側。空なら「特になし」として扱う。 */
  wantBack: shortText,
  accepting: z.boolean(),
  capacity: z.coerce.number().int().min(0).max(20),
  friends: longText,
};

export const senpaiInputSchema = z.object({
  ...senpaiFields,
  university: senpaiFields.university.default(""),
  faculty: senpaiFields.faculty.default(""),
  grade: senpaiFields.grade.default(""),
  circle: senpaiFields.circle.default(""),
  baito: senpaiFields.baito.default(""),
  since: senpaiFields.since.default(""),
  weeklyHours: senpaiFields.weeklyHours.default(""),
  selection: senpaiFields.selection.default(""),
  headline: senpaiFields.headline.default(""),
  wantBack: senpaiFields.wantBack.default(""),
  accepting: senpaiFields.accepting.default(true),
  capacity: senpaiFields.capacity.default(2),
  friends: senpaiFields.friends.default(""),
});

export type SenpaiInput = z.infer<typeof senpaiInputSchema>;

export const senpaiPatchSchema = z
  .object(senpaiFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "更新する項目がありません",
  });

/* ------------------------------------------------------------------ */
/* 企業                                                                 */
/* ------------------------------------------------------------------ */

const companyFields = {
  slug: slugField,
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

/* ------------------------------------------------------------------ */
/* 申し込み                                                             */
/* ------------------------------------------------------------------ */

export const applicationInputSchema = z.object({
  senpaiId: z.string().trim().min(1, "先輩が選ばれていません"),
  wantToKnow: z
    .string()
    .trim()
    .min(1, "聞きたいことを書いてください")
    .max(500, "聞きたいことが長すぎます"),
  giveBack: shortText.default(""),
});

export type ApplicationInput = z.infer<typeof applicationInputSchema>;

/** 先輩側の返事。承認なら枠を1つ選ぶ。 */
export const applicationDecisionSchema = z
  .object({
    status: z.enum(["ACCEPTED", "DECLINED", "MET"], {
      error: "返事の内容が不正です",
    }),
    chosenSlot: tinyText.default(""),
    senpaiReply: shortText.default(""),
  })
  .refine(
    (value) => value.status !== "ACCEPTED" || value.chosenSlot.length > 0,
    { message: "承認するときは日程を1つ選んでください", path: ["chosenSlot"] },
  );

export type ApplicationDecision = z.infer<typeof applicationDecisionSchema>;

/* ------------------------------------------------------------------ */
/* AI の出力                                                            */
/* ------------------------------------------------------------------ */

/**
 * AI に生成させる構造。これがそのまま structured output のスキーマになる。
 *
 * 文字数の上限はプロンプトでも指示しているが、破られたときに UI が崩れないよう
 * スキーマ側でも押さえている(超過分はサーバー側で切り詰める)。
 */
export const matchCandidateSchema = z.object({
  senpai_slug: z
    .string()
    .describe("選んだ先輩の slug。候補リストの中からそのまま1つ"),
  reason: z
    .string()
    .describe("後輩に見せる「なぜこの人か」。共通点に触れる。80字以内"),
  questions: z
    .array(z.string())
    .describe("この先輩にこそ聞くとよい質問。ちょうど3つ、各30字以内"),
  dm_draft: z
    .string()
    .describe("後輩がそのまま送れる申し込み文。150字以内"),
});

export const matchOutputSchema = z.object({
  candidates: z
    .array(matchCandidateSchema)
    .describe("おすすめ順の先輩。1〜3人まで。多くしない"),
  caution: z
    .string()
    .describe("後輩に一つだけ伝えておくこと。40字以内"),
});

export type MatchOutput = z.infer<typeof matchOutputSchema>;
