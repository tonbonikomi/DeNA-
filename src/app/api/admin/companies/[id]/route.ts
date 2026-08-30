import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toCompanyDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { companyPatchSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const patch = await parseJsonBody(request, companyPatchSchema);

    const company = await prisma.company.findUnique({ where: { id } });
    if (!company) throw errors.notFound("企業");

    if (patch.slug && patch.slug !== company.slug) {
      const clash = await prisma.company.findUnique({
        where: { slug: patch.slug },
      });
      if (clash) {
        throw errors.conflict(`slug「${patch.slug}」はすでに使われています。`);
      }
    }

    const updated = await prisma.company.update({ where: { id }, data: patch });
    return NextResponse.json({ company: toCompanyDTO(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;

    const company = await prisma.company.findUnique({
      where: { id },
      include: { _count: { select: { senpais: true } } },
    });
    if (!company) throw errors.notFound("企業");

    // 先輩が紐づいている企業を消すとプロフィールが欠けるので、無効化に倒す。
    if (company._count.senpais > 0) {
      const updated = await prisma.company.update({
        where: { id },
        data: { active: false },
      });
      return NextResponse.json({
        company: toCompanyDTO(updated),
        deactivatedInstead: true,
      });
    }

    await prisma.company.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
