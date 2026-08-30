import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import {
  consultationInclude,
  toCompanyDTO,
  toConsultationDTO,
  toSenpaiDTO,
} from "@/lib/dto";

export const dynamic = "force-dynamic";

/**
 * 運営が見る全体像。Basic 認証の内側にしか置かない。
 *
 * ここだけは先輩の `token`(受付箱の鍵)も返す。先輩がリンクを無くしたときに
 * 再送できないと、届いた申し込みが永久に読まれないままになるため。
 */
export async function GET() {
  try {
    const [consultations, senpais, companies] = await Promise.all([
      prisma.consultation.findMany({
        include: consultationInclude,
        orderBy: { updatedAt: "desc" },
        take: 200,
      }),
      prisma.senpai.findMany({
        include: {
          company: true,
          _count: { select: { applications: true } },
        },
        orderBy: [{ accepting: "desc" }, { createdAt: "desc" }],
      }),
      prisma.company.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
    ]);

    return NextResponse.json({
      consultations: consultations.map(toConsultationDTO),
      senpais: senpais.map((senpai) => ({
        ...toSenpaiDTO(senpai),
        token: senpai.token,
        applicationCount: senpai._count.applications,
      })),
      companies: companies.map(toCompanyDTO),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
