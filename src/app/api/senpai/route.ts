import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";

import { errorResponse, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { toSenpaiDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { linkFriends, upsertPerson } from "@/lib/people";
import { senpaiInputSchema } from "@/lib/schemas";
import { createToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

/** いま話を聞ける先輩。トップページの「誰がいるか」表示に使う。 */
export async function GET() {
  try {
    const senpais = await prisma.senpai.findMany({
      where: { accepting: true, capacity: { gt: 0 } },
      include: { company: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ senpais: senpais.map(toSenpaiDTO) });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * 先輩の登録。
 *
 * アカウントは作らせない。返す `token` が受付箱を開く唯一の鍵なので、
 * 登録直後の画面でリンクを保存してもらう前提にしている。
 */
export async function POST(request: Request) {
  try {
    const { friends, companyId, ...profile } = await parseJsonBody(
      request,
      senpaiInputSchema,
    );

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) throw errors.notFound("インターン先");

    const token = createToken();

    const senpai = await prisma.$transaction(async (tx) => {
      const person = await upsertPerson(tx, profile.name);

      const already = await tx.senpai.findUnique({
        where: { personId: person.id },
      });
      if (already) {
        throw errors.conflict(
          `「${profile.name}」はすでに登録されています。受付箱のリンクから編集してください。`,
        );
      }

      const created = await tx.senpai.create({
        data: {
          ...profile,
          slug: await uniqueSlug(tx),
          token,
          personId: person.id,
          companyId,
        },
        include: { company: true },
      });

      await linkFriends(tx, person.id, friends);
      return created;
    });

    return NextResponse.json(
      { token, senpai: toSenpaiDTO(senpai) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * AI に先輩を指させるための短い識別子。
 * 名前は日本語なので slug にできない。衝突したら引き直す。
 */
async function uniqueSlug(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = `s-${randomBytes(3).toString("hex")}`;
    const clash = await tx.senpai.findUnique({ where: { slug } });
    if (!clash) return slug;
  }
  throw errors.conflict("登録が混み合っています。もう一度お試しください。");
}
