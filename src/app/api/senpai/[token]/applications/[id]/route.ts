import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { parseStringArray, toApplicationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { applicationDecisionSchema, tokenSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string; id: string }> };

/**
 * 先輩の返事。承認・辞退・面談済み。
 *
 * 承認したときだけ枠を1つ確定させ、その先輩の残り受付数を1減らす。
 * 「受けられないのに候補に出続ける」を防ぐのが目的。
 */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const { token: rawToken, id } = await params;
    const token = tokenSchema.parse(rawToken);
    const decision = await parseJsonBody(request, applicationDecisionSchema);

    const senpai = await prisma.senpai.findUnique({ where: { token } });
    if (!senpai) throw errors.notFound("受付箱");

    const application = await prisma.application.findUnique({ where: { id } });
    // 他人の申し込みを触れないよう、トークンの持ち主宛てかを必ず確かめる。
    if (!application || application.senpaiId !== senpai.id) {
      throw errors.notFound("申し込み");
    }
    if (application.status === decision.status) {
      throw errors.conflict("この申し込みはすでにその状態です。");
    }
    if (decision.status === "MET" && application.status !== "ACCEPTED") {
      throw errors.conflict("承認していない申し込みは面談済みにできません。");
    }

    if (decision.status === "ACCEPTED") {
      const slots = parseStringArray(application.slotsJson);
      if (!slots.includes(decision.chosenSlot)) {
        throw errors.invalidInput("提示された日程の中から選んでください。");
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.application.update({
        where: { id },
        data: {
          status: decision.status,
          chosenSlot:
            decision.status === "ACCEPTED" ? decision.chosenSlot : application.chosenSlot,
          senpaiReply: decision.senpaiReply,
        },
        include: { senpai: { include: { company: true } }, consultation: true },
      });

      if (decision.status === "ACCEPTED" && senpai.capacity > 0) {
        await tx.senpai.update({
          where: { id: senpai.id },
          data: { capacity: senpai.capacity - 1 },
        });
      }

      // 後輩側の進み具合も一緒に進める。巻き戻しはしない。
      const nextStatus =
        decision.status === "ACCEPTED"
          ? "ACCEPTED"
          : decision.status === "MET"
            ? "MET"
            : null;
      if (nextStatus) {
        await tx.consultation.update({
          where: { id: application.consultationId },
          data: { status: nextStatus },
        });
      }

      return result;
    });

    return NextResponse.json({
      application: toApplicationDTO(updated, { includeFrom: true }),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
