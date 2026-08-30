import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toApplicationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { applicationInputSchema, tokenSchema } from "@/lib/schemas";
import { nextSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

/**
 * 後輩 → 先輩 の申し込み。
 *
 * 「聞きたいこと」を必須にしているのはマッチャーと同じ考えで、
 * 先輩が読んだ瞬間に何を返せばいいか分かるほうが、承認率が上がるから。
 */
export async function POST(request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const input = await parseJsonBody(request, applicationInputSchema);

    const consultation = await prisma.consultation.findUnique({ where: { token } });
    if (!consultation) throw errors.notFound("相談");

    const senpai = await prisma.senpai.findUnique({
      where: { id: input.senpaiId },
    });
    if (!senpai) throw errors.notFound("先輩");
    if (senpai.personId === consultation.personId) {
      throw errors.invalidInput("自分自身には申し込めません。");
    }
    if (!senpai.accepting || senpai.capacity <= 0) {
      throw errors.conflict(
        `${senpai.name}さんはいま受付を止めています。ほかの候補を見てみてください。`,
      );
    }

    const already = await prisma.application.findUnique({
      where: {
        consultationId_senpaiId: {
          consultationId: consultation.id,
          senpaiId: senpai.id,
        },
      },
    });
    if (already) {
      throw errors.conflict(`${senpai.name}さんにはすでに申し込み済みです。`);
    }

    // 枠は申し込み時点で確定させる。先輩は「どれなら空いてるか」を
    // 聞き返さずに、1つ選ぶだけで返事を終えられる。
    const slots = nextSlots({ count: 4 });

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          consultationId: consultation.id,
          senpaiId: senpai.id,
          wantToKnow: input.wantToKnow,
          giveBack: input.giveBack,
          slotsJson: JSON.stringify(slots),
        },
        include: { senpai: { include: { company: true } } },
      });

      if (consultation.status === "NEW" || consultation.status === "MATCHED") {
        await tx.consultation.update({
          where: { id: consultation.id },
          data: { status: "APPLIED" },
        });
      }

      return created;
    });

    return NextResponse.json(
      { application: toApplicationDTO(application) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
