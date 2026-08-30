import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { juniorInclude, toJuniorDTO } from "@/lib/dto";
import { linkFriends, upsertPerson } from "@/lib/people";
import { juniorInputSchema } from "@/lib/schemas";
import { createToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

/**
 * 後輩の登録。
 *
 * 一覧を返す GET はここに置かない。後輩の属性と申し込み内容は、
 * 本人(トークン)と運営(/api/admin)だけが見られればよい。
 */
export async function POST(request: Request) {
  try {
    const { friends, ...input } = await parseJsonBody(request, juniorInputSchema);
    const token = createToken();

    const junior = await prisma.$transaction(async (tx) => {
      const person = await upsertPerson(tx, input.name);
      const created = await tx.junior.create({
        data: { ...input, token, personId: person.id },
        include: juniorInclude,
      });
      await linkFriends(tx, person.id, friends);
      return created;
    });

    return NextResponse.json(
      { token, junior: toJuniorDTO(junior) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
