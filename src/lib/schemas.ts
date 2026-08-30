import { z } from "zod";

import { SORT_KEYS } from "./rank";

/* ------------------------------------------------------------------ */
/* ステータス                                                           */
/* ------------------------------------------------------------------ */

/** 申し込みのステータス。運用上の並び順どおりに定義している。 */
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
/* 後輩                                                                 */
/* ------------------------------------------------------------------ */

/**
 * 後輩の全フィールド。既定値を持たせていないのが要点で、
 * これを `.partial()` した PATCH は「本当に空のボディ」を空として弾ける。
 */
const juniorFields = {
  name: nameField,
  meta: shortText,
  university: tinyText,
  faculty: tinyText,
  grade: tinyText,
  circle: shortText,
  baito: shortText,
  freeTime: shortText,
  /** 申し込みフォームの初期値になる。登録時点では空でもよい。 */
  wantToKnow: shortText.max(500, "聞きたいことが長すぎます"),
  /** 共通の友達をたどるための、友達の名前(カンマ区切りの自由入力)。 */
  friends: longText,
};

export const juniorInputSchema = z.object({
  ...juniorFields,
  meta: juniorFields.meta.default(""),
  university: juniorFields.university.default(""),
  faculty: juniorFields.faculty.default(""),
  grade: juniorFields.grade.default(""),
  circle: juniorFields.circle.default(""),
  baito: juniorFields.baito.default(""),
  freeTime: juniorFields.freeTime.default(""),
  wantToKnow: juniorFields.wantToKnow.default(""),
  friends: juniorFields.friends.default(""),
});

export type JuniorInput = z.infer<typeof juniorInputSchema>;

export const juniorPatchSchema = z
  .object(juniorFields)
  .partial()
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
  industry: tinyText,
  area: shortText.min(1, "勤務地を入れてください"),
  work: shortText.min(1, "仕事内容を入れてください"),
  hours: shortText.min(1, "稼働時間を入れてください"),
  wage: shortText.min(1, "時給を入れてください"),
  note: shortText,
  active: z.boolean(),
};

export const companyInputSchema = z.object({
  ...companyFields,
  industry: companyFields.industry.default(""),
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
/* 一覧の絞り込み                                                       */
/* ------------------------------------------------------------------ */

/**
 * 先輩一覧のクエリ。URL のクエリ文字列から素直に組み立てられる形にしてある
 * (絞り込んだ状態のURLをそのまま友達に送れるようにするため)。
 */
export const senpaiQuerySchema = z.object({
  q: shortText.default(""),
  industry: tinyText.default(""),
  companyId: tinyText.default(""),
  /** 共通点かつながりがある先輩だけに絞る。 */
  closeOnly: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .transform((value) => value === true || value === "true" || value === "1")
    .default(false),
  sort: z.enum(SORT_KEYS).default("closeness"),
});

export type SenpaiQuery = z.infer<typeof senpaiQuerySchema>;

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
