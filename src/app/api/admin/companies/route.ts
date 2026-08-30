import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toCompanyDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { companyInputSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
    });
    return NextResponse.json({ companies: companies.map(toCompanyDTO) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await parseJsonBody(request, companyInputSchema);

    const existing = await prisma.company.findUnique({
      where: { slug: input.slug },
    });
    if (existing) {
      throw errors.conflict(`slug「${input.slug}」はすでに使われています。`);
    }

    const company = await prisma.company.create({ data: input });
    return NextResponse.json({ company: toCompanyDTO(company) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
