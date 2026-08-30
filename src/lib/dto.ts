import type { Company, Consultation, Match } from "@/generated/prisma/client";
import { z } from "zod";

import { matchBasicSchema, type ConsultationStatus } from "./schemas";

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

export interface MatchDTO {
  id: string;
  company: CompanyDTO;
  reason: string;
  dmReply: string;
  caution: string;
  basics: { q: string; a: string }[];
  slots: string[];
  model: string;
  createdAt: string;
}

export interface ConsultationDTO {
  id: string;
  studentName: string;
  studentMeta: string;
  dmText: string;
  circle: string;
  baito: string;
  freeTime: string;
  memo: string;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;
  /** 直近の生成結果。まだ生成していなければ null。 */
  latestMatch: MatchDTO | null;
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

const basicsArraySchema = z.array(matchBasicSchema);
const slotsArraySchema = z.array(z.string());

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

export function toMatchDTO(match: Match & { company: Company }): MatchDTO {
  return {
    id: match.id,
    company: toCompanyDTO(match.company),
    reason: match.reason,
    dmReply: match.dmReply,
    caution: match.caution,
    basics: parseJsonColumn(match.basicsJson, basicsArraySchema, []),
    slots: parseJsonColumn(match.slotsJson, slotsArraySchema, []),
    model: match.model,
    createdAt: match.createdAt.toISOString(),
  };
}

export function toConsultationDTO(
  consultation: Consultation & { matches: (Match & { company: Company })[] },
): ConsultationDTO {
  const latest = consultation.matches[0];
  return {
    id: consultation.id,
    studentName: consultation.studentName,
    studentMeta: consultation.studentMeta,
    dmText: consultation.dmText,
    circle: consultation.circle,
    baito: consultation.baito,
    freeTime: consultation.freeTime,
    memo: consultation.memo,
    status: consultation.status as ConsultationStatus,
    createdAt: consultation.createdAt.toISOString(),
    updatedAt: consultation.updatedAt.toISOString(),
    latestMatch: latest ? toMatchDTO(latest) : null,
  };
}

/** 一覧・詳細で常に同じ形を返すための include 句。 */
export const consultationInclude = {
  matches: {
    include: { company: true },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
} as const;
