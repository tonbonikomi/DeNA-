import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { juniorInclude, toJuniorDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { linkFriends } from "@/lib/people";
import { juniorPatchSchema, tokenSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const junior = await prisma.junior.findUnique({
      where: { token },
      include: juniorInclude,
    });
    if (!junior) throw errors.notFound("マイページ");
    return NextResponse.json({ junior: toJuniorDTO(junior) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const { friends, ...patch } = await parseJsonBody(request, juniorPatchSchema);

    const existing = await prisma.junior.findUnique({ where: { token } });
    if (!existing) throw errors.notFound("マイページ");

    const junior = await prisma.$transaction(async (tx) => {
      const updated = await tx.junior.update({
        where: { token },
        data: patch,
        include: juniorInclude,
      });
      if (friends) await linkFriends(tx, updated.personId, friends);
      return updated;
    });

    return NextResponse.json({ junior: toJuniorDTO(junior) });
  } catch (error) {
    return errorResponse(error);
  }
}
