import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";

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

const CONSULTATIONS = [
  {
    studentName: "まなみ",
    studentMeta: "経済3回・テニサー",
    dmText: "そういえば三上くんインターンしてたよね?うちもちょっと興味あるかも笑",
    circle: "テニスサークル 週2",
    baito: "塾講師 週3",
    freeTime: "週8時間くらい",
    memo: "マーケっぽいことが気になると言っていた",
  },
  {
    studentName: "大河内",
    studentMeta: "2回・サッカー部",
    dmText: "この前言ってたインターンってやつ、ちょっと気になってます",
    circle: "サッカー部 週4",
    baito: "飲食 週2",
    freeTime: "週6時間くらい",
    memo: "自分から動くタイプではない。誘われて動く",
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

  // 相談は slug のような自然キーを持たないので、空のときだけ入れる。
  const existing = await prisma.consultation.count();
  if (existing === 0) {
    await prisma.consultation.createMany({ data: CONSULTATIONS });
  }

  console.log(
    `seeded: ${COMPANIES.length} companies, ${existing === 0 ? CONSULTATIONS.length : 0} consultations`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
