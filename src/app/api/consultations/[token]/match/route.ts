import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
import { errors } from "@/lib/errors";
import { DEGREE_NONE } from "@/lib/graph";
import { generateMatch } from "@/lib/matching";
import { connectionsFrom, type ResolvedConnection } from "@/lib/people";
import type { PromptSenpai, PromptTrust } from "@/lib/prompt";
import { tokenSchema } from "@/lib/schemas";
import { nextSlots } from "@/lib/slots";
import { sharedTraits } from "@/lib/traits";

export const dynamic = "force-dynamic";
// 生成は数十秒かかることがある。ホスティング側の既定タイムアウトより長く取る。
export const maxDuration = 120;

type Context = { params: Promise<{ token: string }> };

/**
 * 先輩を1〜3人にしぼり、結果を履歴として保存する。
 *
 * 共通点とつながりは AI に作らせず、ここで確定させてからプロンプトに渡す。
 * 「同じ学部です」と言われた根拠が実在することが、このサービスの前提だから。
 *
 * 生成に失敗したときは相談のステータスを触らない。画面の状態が
 * 「候補あり」に変わったのに中身が無い、という食い違いを避けるため。
 */
export async function POST(_request: Request, { params }: Context) {
  try {
    const token = tokenSchema.parse((await params).token);

    const consultation = await prisma.consultation.findUnique({
      where: { token },
      include: { applications: { select: { senpaiId: true } } },
    });
    if (!consultation) throw errors.notFound("相談");

    // すでに申し込んだ先輩は候補から外す。同じ人を出しても選び直せない。
    const appliedIds = consultation.applications.map((a) => a.senpaiId);

    const senpais = await prisma.senpai.findMany({
      where: {
        accepting: true,
        capacity: { gt: 0 },
        id: appliedIds.length > 0 ? { notIn: appliedIds } : undefined,
        // 本人が自分に申し込むことはできない。
        personId: { not: consultation.personId },
      },
      include: { company: true },
      orderBy: { slug: "asc" }, // プロンプトを安定させ、キャッシュを効かせる。
    });

    const connections = await connectionsFrom(
      consultation.personId,
      senpais.map((senpai) => senpai.personId),
    );

    const promptSenpais: PromptSenpai[] = senpais.map((senpai) => ({
      slug: senpai.slug,
      name: senpai.name,
      university: senpai.university,
      faculty: senpai.faculty,
      grade: senpai.grade,
      circle: senpai.circle,
      baito: senpai.baito,
      companyName: senpai.company.name,
      companyArea: senpai.company.area,
      role: senpai.role,
      since: senpai.since,
      weeklyHours: senpai.weeklyHours,
      selection: senpai.selection,
      headline: senpai.headline,
      canTell: senpai.canTell,
      wantBack: senpai.wantBack,
    }));

    const trustBySlug = new Map<
      string,
      { traits: string[]; connection: ReturnType<typeof describe> }
    >();
    const trusts: PromptTrust[] = senpais.map((senpai) => {
      const traits = sharedTraits(consultation, senpai);
      const connection = describe(connections.get(senpai.personId));
      trustBySlug.set(senpai.slug, { traits, connection });
      return { slug: senpai.slug, traits, connection: connection.label };
    });

    const slots = nextSlots();
    const result = await generateMatch({
      junior: {
        studentName: consultation.studentName,
        university: consultation.university,
        faculty: consultation.faculty,
        grade: consultation.grade,
        circle: consultation.circle,
        baito: consultation.baito,
        freeTime: consultation.freeTime,
        wantToKnow: consultation.wantToKnow,
        memo: consultation.memo,
      },
      senpais: promptSenpais,
      trusts,
      slots,
    });

    const bySlug = new Map(senpais.map((senpai) => [senpai.slug, senpai]));

    const updated = await prisma.$transaction(async (tx) => {
      const run = await tx.matchRun.create({
        data: {
          consultationId: consultation.id,
          caution: result.caution,
          model: result.usage.model,
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          latencyMs: result.usage.latencyMs,
        },
      });

      for (const [index, candidate] of result.candidates.entries()) {
        const senpai = bySlug.get(candidate.senpai.slug);
        if (!senpai) continue;
        const trust = trustBySlug.get(senpai.slug);

        await tx.matchCandidate.create({
          data: {
            runId: run.id,
            senpaiId: senpai.id,
            rank: index + 1,
            reason: candidate.reason,
            dmDraft: candidate.dmDraft,
            questionsJson: JSON.stringify(candidate.questions),
            traitsJson: JSON.stringify(trust?.traits ?? []),
            mutualsJson: JSON.stringify(trust?.connection.mutualNames ?? []),
            degree: trust?.connection.degree ?? DEGREE_NONE,
          },
        });
      }

      return tx.consultation.update({
        where: { id: consultation.id },
        // 申し込み以降まで進んだ相談を、再生成で巻き戻さない。
        data: consultation.status === "NEW" ? { status: "MATCHED" } : {},
        include: consultationInclude,
      });
    });

    return NextResponse.json({ consultation: toConsultationDTO(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}

/** つながりを、プロンプトと DB の両方が使える形にほぐす。 */
function describe(connection: ResolvedConnection | undefined) {
  const degree = connection?.degree ?? DEGREE_NONE;
  const mutualNames = connection?.mutualNames ?? [];
  const label =
    degree === 0
      ? "直接の友達"
      : degree === 1
        ? `共通の友達 ${mutualNames.length}人(${mutualNames.slice(0, 3).join("・")})`
        : "つながりなし";
  return { degree, mutualNames, label };
}
