import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { linkFriends } from "@/lib/people";
import { consultationPatchSchema, tokenSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const consultation = await prisma.consultation.findUnique({
      where: { token },
      include: consultationInclude,
    });
    if (!consultation) throw errors.notFound("相談");
    return NextResponse.json({ consultation: toConsultationDTO(consultation) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const { friends, ...patch } = await parseJsonBody(
      request,
      consultationPatchSchema,
    );

    const existing = await prisma.consultation.findUnique({ where: { token } });
    if (!existing) throw errors.notFound("相談");

    const consultation = await prisma.$transaction(async (tx) => {
      const updated = await tx.consultation.update({
        where: { token },
        data: patch,
        include: consultationInclude,
      });
      if (friends) await linkFriends(tx, updated.personId, friends);
      return updated;
    });

    return NextResponse.json({ consultation: toConsultationDTO(consultation) });
  } catch (error) {
    return errorResponse(error);
  }
}
