import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePersonKey } from "../src/lib/graph";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  }),
});

/** 人力 MVP の想定に合わせた初期プール。運用開始後は画面から足していく。 */
const COMPANIES = [
  {
    slug: "anchor",
    name: "Anchor.",
    area: "京都・リモート可",
    work: "SNSマーケ・学生向け企画",
    hours: "週8h〜",
    wage: "時給1,200円",
    note: "未経験前提。京大生インターン多数",
  },
  {
    slug: "manabiba",
    name: "まなびば",
    area: "大阪・週1出社",
    work: "教育系スタートアップの営業同行",
    hours: "週6h〜",
    wage: "時給1,150円",
    note: "人と話すのが好きな人向け",
  },
  {
    slug: "career-tsugumi",
    name: "キャリアつぐみ",
    area: "フルリモート",
    work: "キャリア面談の運営サポート",
    hours: "週6h〜",
    wage: "時給1,100円",
    note: "就活の情報が自然に集まる",
  },
  {
    slug: "kotonoha-saas",
    name: "コトノハSaaS",
    area: "京都・リモート可",
    work: "カスタマーサクセス補助",
    hours: "週10h〜",
    wage: "時給1,300円",
    note: "コツコツ型。IT職種に興味がある人向け",
  },
  {
    slug: "utsuwa",
    name: "うつわ商店",
    area: "大阪・リモート可",
    work: "EC運営・商品企画の補助",
    hours: "週8h〜",
    wage: "時給1,150円",
    note: "ものづくり・企画が好きな人向け",
  },
];

/**
 * 初期の先輩。token は開発用に読める固定値にしてある
 * (本番の登録では 16 バイトのランダム値が発行される)。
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

async function main() {
  for (const company of COMPANIES) {
    await prisma.company.upsert({
      where: { slug: company.slug },
      update: company,
      create: company,
    });
  }

  for (const { companySlug, friends, ...profile } of SENPAIS) {
    const company = await prisma.company.findUniqueOrThrow({
      where: { slug: companySlug },
    });

    const person = await upsertPerson(profile.name);
    await prisma.senpai.upsert({
      where: { slug: profile.slug },
      update: { ...profile, companyId: company.id, personId: person.id },
      create: { ...profile, companyId: company.id, personId: person.id },
    });

    for (const friendName of friends) {
      const friend = await upsertPerson(friendName);
      if (friend.id === person.id) continue;
      const [aId, bId] =
        person.id < friend.id ? [person.id, friend.id] : [friend.id, person.id];
      await prisma.friendship.upsert({
        where: { aId_bId: { aId, bId } },
        update: {},
        create: { aId, bId },
      });
    }
  }

  console.log(
    `seeded: ${COMPANIES.length} companies, ${SENPAIS.length} senpais`,
  );
  console.log("先輩の受付箱(開発用):");
  for (const senpai of SENPAIS) {
    console.log(`  ${senpai.name}: /senpai/${senpai.token}`);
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
