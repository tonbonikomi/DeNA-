import type {
  Application,
  Company,
  Consultation,
  MatchCandidate,
  MatchRun,
  Senpai,
} from "@/generated/prisma/client";
import { z } from "zod";

import { connectionLabel, type Degree } from "./graph";
import type { ApplicationStatus, ConsultationStatus } from "./schemas";

/* ------------------------------------------------------------------ */
/* 企業                                                                 */
/* ------------------------------------------------------------------ */

/** ブラウザに渡す形。Prisma の行をそのまま返さず、JSON 列をほどいて型を付ける。 */
export interface CompanyDTO {
  id: string;
  slug: string;
  name: string;
  area: string;
  work: string;
  hours: string;
  wage: string;
  note: string;
  active: boolean;
}

export function toCompanyDTO(company: Company): CompanyDTO {
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    area: company.area,
    work: company.work,
    hours: company.hours,
    wage: company.wage,
    note: company.note,
    active: company.active,
  };
}

/* ------------------------------------------------------------------ */
/* 先輩                                                                 */
/* ------------------------------------------------------------------ */

/**
 * 後輩にも見せる先輩プロフィール。
 * `token` は本人の受付箱を開く鍵なので、この形には絶対に入れない。
 */
export interface SenpaiDTO {
  id: string;
  slug: string;
  name: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  company: CompanyDTO;
  role: string;
  since: string;
  weeklyHours: string;
  selection: string;
  headline: string;
  canTell: string;
  wantBack: string;
  accepting: boolean;
  capacity: number;
}

export type SenpaiWithCompany = Senpai & { company: Company };

export function toSenpaiDTO(senpai: SenpaiWithCompany): SenpaiDTO {
  return {
    id: senpai.id,
    slug: senpai.slug,
    name: senpai.name,
    university: senpai.university,
    faculty: senpai.faculty,
    grade: senpai.grade,
    circle: senpai.circle,
    baito: senpai.baito,
    company: toCompanyDTO(senpai.company),
    role: senpai.role,
    since: senpai.since,
    weeklyHours: senpai.weeklyHours,
    selection: senpai.selection,
    headline: senpai.headline,
    canTell: senpai.canTell,
    wantBack: senpai.wantBack,
    accepting: senpai.accepting,
    capacity: senpai.capacity,
  };
}

/* ------------------------------------------------------------------ */
/* JSON 列                                                              */
/* ------------------------------------------------------------------ */

const stringArraySchema = z.array(z.string());

/**
 * SQLite に文字列で入れた JSON を安全にほどく。
 * 壊れた行があっても一覧全体が 500 にならないよう、空配列に落とす。
 */
function parseJsonColumn<T>(raw: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

export function parseStringArray(raw: string): string[] {
  return parseJsonColumn(raw, stringArraySchema, []);
}

/* ------------------------------------------------------------------ */
/* マッチ結果                                                           */
/* ------------------------------------------------------------------ */

export interface CandidateDTO {
  id: string;
  rank: number;
  senpai: SenpaiDTO;
  reason: string;
  dmDraft: string;
  questions: string[];
  /** サーバー側で算出した共通点バッジ。AI の推測は入っていない。 */
  traits: string[];
  /** 共通の友達の名前。 */
  mutuals: string[];
  degree: Degree;
  /** 「まなみさんが共通の友達」のような1行。 */
  connection: string;
}

export type CandidateWithSenpai = MatchCandidate & { senpai: SenpaiWithCompany };

export function toCandidateDTO(candidate: CandidateWithSenpai): CandidateDTO {
  const mutuals = parseStringArray(candidate.mutualsJson);
  const degree = clampDegree(candidate.degree);
  return {
    id: candidate.id,
    rank: candidate.rank,
    senpai: toSenpaiDTO(candidate.senpai),
    reason: candidate.reason,
    dmDraft: candidate.dmDraft,
    questions: parseStringArray(candidate.questionsJson),
    traits: parseStringArray(candidate.traitsJson),
    mutuals,
    degree,
    connection: connectionLabel(degree, mutuals),
  };
}

/** DB に想定外の値が入っていても UI が落ちないようにする。 */
function clampDegree(value: number): Degree {
  return value === 0 || value === 1 ? value : 2;
}

export interface MatchRunDTO {
  id: string;
  caution: string;
  candidates: CandidateDTO[];
  model: string;
  createdAt: string;
}

export type RunWithCandidates = MatchRun & { candidates: CandidateWithSenpai[] };

export function toMatchRunDTO(run: RunWithCandidates): MatchRunDTO {
  return {
    id: run.id,
    caution: run.caution,
    candidates: run.candidates.map(toCandidateDTO),
    model: run.model,
    createdAt: run.createdAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* 申し込み                                                             */
/* ------------------------------------------------------------------ */

export interface ApplicationDTO {
  id: string;
  senpai: SenpaiDTO;
  /** 申し込んだ後輩。先輩の受付箱でだけ埋まる。 */
  from: {
    name: string;
    meta: string;
    university: string;
    faculty: string;
    grade: string;
    circle: string;
    baito: string;
    freeTime: string;
  } | null;
  wantToKnow: string;
  giveBack: string;
  status: ApplicationStatus;
  slots: string[];
  chosenSlot: string;
  senpaiReply: string;
  createdAt: string;
}

export type ApplicationWithRelations = Application & {
  senpai: SenpaiWithCompany;
  consultation?: Consultation;
};

export function toApplicationDTO(
  application: ApplicationWithRelations,
  options: { includeFrom?: boolean } = {},
): ApplicationDTO {
  const consultation = options.includeFrom ? application.consultation : undefined;
  return {
    id: application.id,
    senpai: toSenpaiDTO(application.senpai),
    from: consultation
      ? {
          name: consultation.studentName,
          meta: consultation.studentMeta,
          university: consultation.university,
          faculty: consultation.faculty,
          grade: consultation.grade,
          circle: consultation.circle,
          baito: consultation.baito,
          freeTime: consultation.freeTime,
        }
      : null,
    wantToKnow: application.wantToKnow,
    giveBack: application.giveBack,
    status: application.status as ApplicationStatus,
    slots: parseStringArray(application.slotsJson),
    chosenSlot: application.chosenSlot,
    senpaiReply: application.senpaiReply,
    createdAt: application.createdAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* 相談                                                                 */
/* ------------------------------------------------------------------ */

export interface ConsultationDTO {
  id: string;
  token: string;
  studentName: string;
  studentMeta: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  freeTime: string;
  wantToKnow: string;
  memo: string;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;
  /** 直近の生成結果。まだ生成していなければ null。 */
  latestRun: MatchRunDTO | null;
  /** すでに申し込んだぶん。候補カードの二重申し込み防止にも使う。 */
  applications: ApplicationDTO[];
}

export type ConsultationWithRelations = Consultation & {
  runs: RunWithCandidates[];
  applications: ApplicationWithRelations[];
};

export function toConsultationDTO(
  consultation: ConsultationWithRelations,
): ConsultationDTO {
  const latest = consultation.runs[0];
  return {
    id: consultation.id,
    token: consultation.token,
    studentName: consultation.studentName,
    studentMeta: consultation.studentMeta,
    university: consultation.university,
    faculty: consultation.faculty,
    grade: consultation.grade,
    circle: consultation.circle,
    baito: consultation.baito,
    freeTime: consultation.freeTime,
    wantToKnow: consultation.wantToKnow,
    memo: consultation.memo,
    status: consultation.status as ConsultationStatus,
    createdAt: consultation.createdAt.toISOString(),
    updatedAt: consultation.updatedAt.toISOString(),
    latestRun: latest ? toMatchRunDTO(latest) : null,
    applications: consultation.applications.map((application) =>
      toApplicationDTO(application),
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Prisma の include 句                                                 */
/* ------------------------------------------------------------------ */

const senpaiInclude = { company: true } as const;

/** 一覧・詳細で常に同じ形を返すための include 句。 */
export const consultationInclude = {
  runs: {
    include: {
      candidates: {
        include: { senpai: { include: senpaiInclude } },
        orderBy: { rank: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
  applications: {
    include: { senpai: { include: senpaiInclude } },
    orderBy: { createdAt: "desc" },
  },
} as const;

/** 先輩の受付箱。届いた申し込みに、後輩のプロフィールを添える。 */
export const senpaiInboxInclude = {
  company: true,
  applications: {
    include: { senpai: { include: senpaiInclude }, consultation: true },
    orderBy: { createdAt: "desc" },
  },
} as const;
