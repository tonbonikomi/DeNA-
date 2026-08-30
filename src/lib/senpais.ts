import { prisma } from "./db";
import {
  connectionLabel,
  toSenpaiDTO,
  type SenpaiListItemDTO,
} from "./dto";
import { DEGREE_NONE } from "./graph";
import { connectionsFrom } from "./people";
import type { ApplicationStatus } from "./schemas";
import { sharedTraits } from "./traits";

/**
 * ある後輩から見た先輩一覧を、まるごと1回で組み立てる。
 *
 * 共通点とつながりは後輩ごとに変わるので、DB のカラムには持たせず
 * ここで毎回算出する。数十〜数百人規模を前提にした割り切りで、
 * 増えてきたら Person 側にキャッシュを持たせる余地を残してある。
 */
export async function loadSenpaiList(junior: {
  id: string;
  personId: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
}): Promise<SenpaiListItemDTO[]> {
  const [senpais, applications] = await Promise.all([
    prisma.senpai.findMany({
      where: {
        accepting: true,
        capacity: { gt: 0 },
        // 自分自身は一覧に出さない。
        personId: { not: junior.personId },
      },
      include: { company: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.application.findMany({
      where: { juniorId: junior.id },
      select: { senpaiId: true, status: true },
    }),
  ]);

  const applied = new Map(
    applications.map((a) => [a.senpaiId, a.status as ApplicationStatus]),
  );
  const connections = await connectionsFrom(
    junior.personId,
    senpais.map((senpai) => senpai.personId),
  );

  return senpais.map((senpai) => {
    const connection = connections.get(senpai.personId);
    const degree = connection?.degree ?? DEGREE_NONE;
    const mutuals = connection?.mutualNames ?? [];
    return {
      senpai: toSenpaiDTO(senpai),
      traits: sharedTraits(junior, senpai),
      mutuals,
      degree,
      connection: connectionLabel(degree, mutuals),
      // 並び替えは buildSenpaiList が上書きする。ここでは 0 を置くだけ。
      score: 0,
      appliedStatus: applied.get(senpai.id) ?? null,
    };
  });
}
