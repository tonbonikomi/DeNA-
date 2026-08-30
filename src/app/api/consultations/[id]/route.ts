import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { consultationPatchSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const consultation = await prisma.consultation.findUnique({
      where: { id },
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
    const { id } = await params;
    const patch = await parseJsonBody(request, consultationPatchSchema);

    const existing = await prisma.consultation.findUnique({ where: { id } });
    if (!existing) throw errors.notFound("相談");

    const consultation = await prisma.consultation.update({
      where: { id },
      data: patch,
      include: consultationInclude,
    });
    return NextResponse.json({ consultation: toConsultationDTO(consultation) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const existing = await prisma.consultation.findUnique({ where: { id } });
    if (!existing) throw errors.notFound("相談");

    await prisma.consultation.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
