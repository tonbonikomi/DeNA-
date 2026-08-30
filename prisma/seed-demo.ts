import path from "node:path";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePersonKey } from "../src/lib/graph";

// Prisma 7 は .env を自動で読まない。
try {
  process.loadEnvFile(path.join(process.cwd(), ".env"));
} catch {
  // .env が無い場合は、すでに環境変数が入っている前提で続ける。
}

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error(
    "DATABASE_URL が設定されていません。.env に PostgreSQL の接続URLを入れてください。",
  );
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/**
 * 動作確認用の先輩。token は開けるように固定値にしてある。
 *
 * この token は誰でも推測できる。受付箱には申し込んだ後輩の属性と本文が
 * 出るので、公開しているデータベースにこのファイルを流してはいけない。
 * 本番の登録では 16 バイトのランダム値が発行される。
 */
const SENPAIS = [
  {
    slug: "s-mikami",
    token: "dev0000000000000000000000mikami",
    name: "三上",
    university: "京都大学",
    faculty: "経済学部",
    grade: "4回生",
    circle: "テニスサークル",
    baito: "塾講師",
    companySlug: "anchor",
    role: "SNSマーケ",
    since: "2回の春から",
    weeklyHours: "週10h",
    selection: "面接1回だけ。志望動機より、週に何時間動けるかを聞かれた",
    headline: "意識高くないけど2年続いてます",
    canTell: "サークルとの両立の仕方、実際の1週間の使い方",
    wantBack: "よかったら同じ学部の友達にも紹介してほしい",
    friends: ["まなみ", "大河内", "さくら"],
  },
  {
    slug: "s-sakura",
    token: "dev0000000000000000000000sakura",
    name: "さくら",
    university: "京都大学",
    faculty: "文学部",
    grade: "3回生",
    circle: "軽音サークル",
    baito: "カフェ",
    companySlug: "career-tsugumi",
    role: "キャリア面談の運営",
    since: "3回の春から",
    weeklyHours: "週6h",
    selection: "面接なし。1時間の面談で「まず1ヶ月やってみる?」と言われた",
    headline: "週6hでも十分やれてます",
    canTell: "文系でも入れるインターンの探し方、辞めどきの決め方",
    wantBack: "",
    friends: ["まなみ", "三上"],
  },
  {
    slug: "s-okouchi",
    token: "dev000000000000000000000okouchi",
    name: "大河内",
    university: "京都大学",
    faculty: "工学部",
    grade: "3回生",
    circle: "サッカー部",
    baito: "飲食",
    companySlug: "kotonoha-saas",
    role: "カスタマーサクセス補助",
    since: "2回の秋から",
    weeklyHours: "週12h",
    selection: "エントリーシートあり。書くのは大変だったが面接は雑談だった",
    headline: "部活と両立してます",
    canTell: "体育会と両立するときの時間の作り方、リモートの実際",
    wantBack: "部活の後輩にも声をかけてくれると嬉しい",
    friends: ["三上", "ゆうた"],
  },
];

/** 動作確認用の後輩。同じ理由で、これもローカル専用。 */
const JUNIORS = [
  {
    token: "dev00000000000000000000000manami",
    name: "まなみ",
    university: "京都大学",
    faculty: "経済学部",
    grade: "3回生",
    circle: "テニサー 週2",
    baito: "塾講師 週3",
    freeTime: "週8時間くらい",
    wantToKnow: "サークルと両立できる?そもそも何するの?",
    friends: ["三上", "さくら"],
  },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "本番環境では実行できません。動作確認用のURLが推測できてしまうためです。",
    );
  }

  for (const { companySlug, friends, ...profile } of SENPAIS) {
    const company = await prisma.company.findUnique({
      where: { slug: companySlug },
    });
    if (!company) {
      throw new Error(
        `インターン先 ${companySlug} がありません。先に npm run db:seed を実行してください。`,
      );
    }

    const person = await upsertPerson(profile.name);
    await prisma.senpai.upsert({
      where: { slug: profile.slug },
      update: { ...profile, companyId: company.id, personId: person.id },
      create: { ...profile, companyId: company.id, personId: person.id },
    });
    await linkAll(person.id, friends);
  }

  for (const { friends, ...profile } of JUNIORS) {
    const person = await upsertPerson(profile.name);
    await prisma.junior.upsert({
      where: { token: profile.token },
      update: { ...profile, personId: person.id },
      create: { ...profile, personId: person.id },
    });
    await linkAll(person.id, friends);
  }

  console.log(`seeded demo: ${SENPAIS.length} senpais, ${JUNIORS.length} juniors`);
  console.log("\n動作確認用のURL:");
  for (const junior of JUNIORS) {
    console.log(`  後輩 ${junior.name} のマイページ: /u/${junior.token}`);
  }
  for (const senpai of SENPAIS) {
    console.log(`  先輩 ${senpai.name} の受付箱:     /senpai/${senpai.token}`);
  }
}

/** 友達関係を張る。(aId, bId) を昇順に正規化して1本にまとめる。 */
async function linkAll(personId: string, friendNames: readonly string[]) {
  for (const friendName of friendNames) {
    const friend = await upsertPerson(friendName);
    if (friend.id === personId) continue;
    const [aId, bId] =
      personId < friend.id ? [personId, friend.id] : [friend.id, personId];
    await prisma.friendship.upsert({
      where: { aId_bId: { aId, bId } },
      update: {},
      create: { aId, bId },
    });
  }
}

async function upsertPerson(name: string) {
  return prisma.person.upsert({
    where: { key: normalizePersonKey(name) },
    update: {},
    create: { key: normalizePersonKey(name), name },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
