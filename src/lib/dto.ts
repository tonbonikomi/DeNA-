import type {
  Application,
  Company,
  Junior,
  Senpai,
} from "@/generated/prisma/client";
import { z } from "zod";

import { connectionLabel, DEGREE_NONE, type Degree } from "./graph";
import type { ApplicationStatus } from "./schemas";

/* ------------------------------------------------------------------ */
/* 企業                                                                 */
/* ------------------------------------------------------------------ */

/** ブラウザに渡す形。Prisma の行をそのまま返さず、JSON 列をほどいて型を付ける。 */
export interface CompanyDTO {
  id: string;
  slug: string;
  name: string;
  industry: string;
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
    industry: company.industry,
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
 * 一覧とプロフィールに出す先輩。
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

/**
 * 一覧に並ぶ1行。先輩そのものに、後輩から見た「近さ」を添えた形。
 *
 * 近さは後輩ごとに変わるので Senpai には持たせず、一覧を組むときに算出する。
 */
export interface SenpaiListItemDTO {
  senpai: SenpaiDTO;
  /** サーバー側で照合した共通点。AI の推測は入っていない。 */
  traits: string[];
  /** 共通の友達の名前。 */
  mutuals: string[];
  degree: Degree;
  /** 「三上さんが共通の友達」のような1行。 */
  connection: string;
  /** 並び替えに使ったスコア。画面には出さない。 */
  score: number;
  /** すでに申し込み済みならその状態。カードのボタンが切り替わる。 */
  appliedStatus: ApplicationStatus | null;
}

/* ------------------------------------------------------------------ */
/* JSON 列                                                              */
/* ------------------------------------------------------------------ */

const stringArraySchema = z.array(z.string());

/**
 * SQLite に文字列で入れた JSON を安全にほどく。
 * 壊れた行があっても一覧全体が 500 にならないよう、空配列に落とす。
 */
export function parseStringArray(raw: string): string[] {
  try {
    const result = stringArraySchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

/** DB に想定外の値が入っていても UI が落ちないようにする。 */
export function clampDegree(value: number): Degree {
  return value === 0 || value === 1 ? value : DEGREE_NONE;
}

export { connectionLabel };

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
  junior?: Junior;
};

export function toApplicationDTO(
  application: ApplicationWithRelations,
  options: { includeFrom?: boolean } = {},
): ApplicationDTO {
  const junior = options.includeFrom ? application.junior : undefined;
  return {
    id: application.id,
    senpai: toSenpaiDTO(application.senpai),
    from: junior
      ? {
          name: junior.name,
          meta: junior.meta,
          university: junior.university,
          faculty: junior.faculty,
          grade: junior.grade,
          circle: junior.circle,
          baito: junior.baito,
          freeTime: junior.freeTime,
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
/* 後輩                                                                 */
/* ------------------------------------------------------------------ */

export interface JuniorDTO {
  id: string;
  token: string;
  name: string;
  meta: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  freeTime: string;
  wantToKnow: string;
  createdAt: string;
  updatedAt: string;
  applications: ApplicationDTO[];
}

export type JuniorWithApplications = Junior & {
  applications: ApplicationWithRelations[];
};

export function toJuniorDTO(junior: JuniorWithApplications): JuniorDTO {
  return {
    id: junior.id,
    token: junior.token,
    name: junior.name,
    meta: junior.meta,
    university: junior.university,
    faculty: junior.faculty,
    grade: junior.grade,
    circle: junior.circle,
    baito: junior.baito,
    freeTime: junior.freeTime,
    wantToKnow: junior.wantToKnow,
    createdAt: junior.createdAt.toISOString(),
    updatedAt: junior.updatedAt.toISOString(),
    applications: junior.applications.map((application) =>
      toApplicationDTO(application),
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Prisma の include 句                                                 */
/* ------------------------------------------------------------------ */

const senpaiInclude = { company: true } as const;

/** 一覧・詳細で常に同じ形を返すための include 句。 */
export const juniorInclude = {
  applications: {
    include: { senpai: { include: senpaiInclude } },
    orderBy: { createdAt: "desc" },
  },
} as const;

/** 先輩の受付箱。届いた申し込みに、後輩のプロフィールを添える。 */
export const senpaiInboxInclude = {
  company: true,
  applications: {
    include: { senpai: { include: senpaiInclude }, junior: true },
    orderBy: { createdAt: "desc" },
  },
} as const;
