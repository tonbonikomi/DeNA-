import type { PrismaClient } from "@/generated/prisma/client";

import { prisma } from "./db";
import {
  buildAdjacency,
  connectionBetween,
  normalizePersonKey,
  parseNameList,
  type Connection,
  type Edge,
} from "./graph";

/** トランザクション内でも使えるように、最小限の口だけを型にしている。 */
type Db = PrismaClient | Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

/**
 * 名前から人物ノードを引く。無ければ作る。
 *
 * 学生が手で打った友達の名前もここを通るので、正規化キーで寄せる。
 */
export async function upsertPerson(
  db: Db,
  name: string,
): Promise<{ id: string; name: string }> {
  const trimmed = name.trim();
  const key = normalizePersonKey(trimmed);
  if (!key) throw new Error("cannot upsert a person without a name");

  const person = await db.person.upsert({
    where: { key },
    // 表記ゆれで既存の名前を上書きしない。先に登録された表記を正とする。
    update: {},
    create: { key, name: trimmed },
  });
  return { id: person.id, name: person.name };
}

/**
 * 「友達の名前」の自由入力を、グラフの辺として保存する。
 *
 * 追加のみで、消さない。同じ辺を後輩と先輩の両方が書いても1本にまとまるよう
 * (aId, bId) を昇順に正規化してから upsert する。
 */
export async function linkFriends(
  db: Db,
  personId: string,
  rawNames: string,
): Promise<number> {
  const names = parseNameList(rawNames);
  let linked = 0;

  for (const name of names) {
    const friend = await upsertPerson(db, name);
    if (friend.id === personId) continue;

    const [aId, bId] =
      personId < friend.id ? [personId, friend.id] : [friend.id, personId];
    await db.friendship.upsert({
      where: { aId_bId: { aId, bId } },
      update: {},
      create: { aId, bId },
    });
    linked += 1;
  }

  return linked;
}

export interface ResolvedConnection extends Connection {
  /** 共通の友達の表示名。ID のままでは画面に出せない。 */
  mutualNames: string[];
}

/**
 * 後輩1人と、複数の先輩とのつながりをまとめて求める。
 *
 * 友達関係は数百〜数千行の想定なので、全件読んでメモリ上でグラフを組む。
 * SQL で2ホップを引くより、ここで持つほうが読みやすくテストしやすい。
 */
export async function connectionsFrom(
  fromPersonId: string,
  toPersonIds: readonly string[],
): Promise<Map<string, ResolvedConnection>> {
  const result = new Map<string, ResolvedConnection>();
  if (toPersonIds.length === 0) return result;

  const edges: Edge[] = await prisma.friendship.findMany({
    select: { aId: true, bId: true },
  });
  const adjacency = buildAdjacency(edges);

  const connections = toPersonIds.map((toId) => ({
    toId,
    connection: connectionBetween(adjacency, fromPersonId, toId),
  }));

  const mutualIds = [...new Set(connections.flatMap((c) => c.connection.mutualIds))];
  const names = await namesOf(mutualIds);

  for (const { toId, connection } of connections) {
    result.set(toId, {
      ...connection,
      mutualNames: connection.mutualIds
        .map((id) => names.get(id))
        .filter((name): name is string => Boolean(name)),
    });
  }

  return result;
}

async function namesOf(ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const people = await prisma.person.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, name: true },
  });
  return new Map(people.map((person) => [person.id, person.name]));
}
