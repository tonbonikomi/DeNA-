import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { senpaiInboxInclude, toApplicationDTO, toSenpaiDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { linkFriends } from "@/lib/people";
import { senpaiPatchSchema, tokenSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

/** 受付箱。届いた申し込みには、後輩のプロフィールも添えて返す。 */
export async function GET(_request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);

    const senpai = await prisma.senpai.findUnique({
      where: { token },
      include: senpaiInboxInclude,
    });
    if (!senpai) throw errors.notFound("受付箱");

    return NextResponse.json({
      senpai: toSenpaiDTO(senpai),
      applications: senpai.applications.map((application) =>
        // 自分宛ての申し込みなので、後輩の属性まで見せてよい。
        toApplicationDTO(application, { includeFrom: true }),
      ),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

/** プロフィールの編集。受付の停止・再開もここ。 */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);
    const { friends, ...patch } = await parseJsonBody(request, senpaiPatchSchema);

    const existing = await prisma.senpai.findUnique({ where: { token } });
    if (!existing) throw errors.notFound("受付箱");

    if (patch.companyId && patch.companyId !== existing.companyId) {
      const company = await prisma.company.findUnique({
        where: { id: patch.companyId },
      });
      if (!company) throw errors.notFound("インターン先");
    }

    const senpai = await prisma.$transaction(async (tx) => {
      const updated = await tx.senpai.update({
        where: { token },
        data: patch,
        include: senpaiInboxInclude,
      });
      if (friends) await linkFriends(tx, updated.personId, friends);
      return updated;
    });

    return NextResponse.json({
      senpai: toSenpaiDTO(senpai),
      applications: senpai.applications.map((application) =>
        toApplicationDTO(application, { includeFrom: true }),
      ),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
