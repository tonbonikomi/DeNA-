import { NextResponse } from "next/server";
import { z } from "zod";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { consultationInputSchema, statusSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  status: statusSchema.optional(),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = listQuerySchema.parse({
      status: url.searchParams.get("status") ?? undefined,
    });

    const consultations = await prisma.consultation.findMany({
      where: query.status ? { status: query.status } : undefined,
      include: consultationInclude,
      orderBy: { updatedAt: "desc" },
      take: 200,
    });

    return NextResponse.json({
      consultations: consultations.map(toConsultationDTO),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await parseJsonBody(request, consultationInputSchema);
    const consultation = await prisma.consultation.create({
      data: input,
      include: consultationInclude,
    });
    return NextResponse.json(
      { consultation: toConsultationDTO(consultation) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
