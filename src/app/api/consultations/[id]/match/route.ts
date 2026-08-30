import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { generateMatch } from "@/lib/matching";
import { nextSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";
// 生成は数十秒かかることがある。ホスティング側の既定タイムアウトより長く取る。
export const maxDuration = 120;

type Context = { params: Promise<{ id: string }> };

/**
 * 1社しぼって返信文を作り、結果を履歴として保存する。
 *
 * 生成に失敗したときは相談のステータスを触らない。相談役の手元の状態が
 * 「候補あり」に変わったのに中身が無い、という食い違いを避けるため。
 */
export async function POST(_request: Request, { params }: Context) {
  try {
    const { id } = await params;

    const consultation = await prisma.consultation.findUnique({ where: { id } });
    if (!consultation) throw errors.notFound("相談");

    const companies = await prisma.company.findMany({
      where: { active: true },
      orderBy: { slug: "asc" }, // プロンプトを安定させ、キャッシュを効かせる。
    });

    const slots = nextSlots();
    const result = await generateMatch({
      student: {
        studentName: consultation.studentName,
        dmText: consultation.dmText,
        circle: consultation.circle,
        baito: consultation.baito,
        freeTime: consultation.freeTime,
        memo: consultation.memo,
      },
      companies,
      slots,
    });

    const company = companies.find((c) => c.slug === result.company.slug);
    if (!company) throw errors.notFound("企業");

    const updated = await prisma.$transaction(async (tx) => {
      await tx.match.create({
        data: {
          consultationId: consultation.id,
          companyId: company.id,
          reason: result.output.reason,
          dmReply: result.output.dm_reply,
          caution: result.output.caution,
          basicsJson: JSON.stringify(result.output.basics),
          slotsJson: JSON.stringify(slots),
          model: result.usage.model,
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          latencyMs: result.usage.latencyMs,
        },
      });

      return tx.consultation.update({
        where: { id: consultation.id },
        // 送信済み以降まで進んだ相談を、再生成で巻き戻さない。
        data: consultation.status === "NEW" ? { status: "MATCHED" } : {},
        include: consultationInclude,
      });
    });

    return NextResponse.json({ consultation: toConsultationDTO(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}
