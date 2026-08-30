import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { linkFriends, upsertPerson } from "@/lib/people";
import { consultationInputSchema } from "@/lib/schemas";
import { createToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

/**
 * 後輩の相談を1件作る。
 *
 * 一覧を返す GET はここに置かない。相談には後輩の属性が入るので、
 * 見えるのは本人(トークン)と運営(/api/admin)だけにしている。
 */
export async function POST(request: Request) {
  try {
    const { friends, ...input } = await parseJsonBody(
      request,
      consultationInputSchema,
    );
    const token = createToken();

    const consultation = await prisma.$transaction(async (tx) => {
      const person = await upsertPerson(tx, input.studentName);
      const created = await tx.consultation.create({
        data: { ...input, token, personId: person.id },
        include: consultationInclude,
      });
      await linkFriends(tx, person.id, friends);
      return created;
    });

    return NextResponse.json(
      { token, consultation: toConsultationDTO(consultation) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
