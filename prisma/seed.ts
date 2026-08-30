import path from "node:path";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

// Prisma 7 は .env を自動で読まない。npm run db:seed から直接叩かれる経路でも
// 接続できるよう、ここでも読んでおく(無ければ環境変数をそのまま使う)。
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

// このファイルが入れるのはインターン先マスタだけ。先輩が登録するときの
// 選択肢が空だと登録自体ができないので、本番でも1回は流す必要がある。
// 動作確認用の人物データは seed-demo.ts に分けてある。

/** 初期のインターン先マスタ。運用開始後は /admin/companies から足していく。 */
const COMPANIES = [
  {
    slug: "anchor",
    name: "Anchor.",
    industry: "マーケティング",
    area: "京都・リモート可",
    work: "SNSマーケ・学生向け企画",
    hours: "週8h〜",
    wage: "時給1,200円",
    note: "未経験前提。京大生インターン多数",
  },
  {
    slug: "manabiba",
    name: "まなびば",
    industry: "教育",
    area: "大阪・週1出社",
    work: "教育系スタートアップの営業同行",
    hours: "週6h〜",
    wage: "時給1,150円",
    note: "人と話すのが好きな人向け",
  },
  {
    slug: "career-tsugumi",
    name: "キャリアつぐみ",
    industry: "人材",
    area: "フルリモート",
    work: "キャリア面談の運営サポート",
    hours: "週6h〜",
    wage: "時給1,100円",
    note: "就活の情報が自然に集まる",
  },
  {
    slug: "kotonoha-saas",
    name: "コトノハSaaS",
    industry: "IT・SaaS",
    area: "京都・リモート可",
    work: "カスタマーサクセス補助",
    hours: "週10h〜",
    wage: "時給1,300円",
    note: "コツコツ型。IT職種に興味がある人向け",
  },
  {
    slug: "utsuwa",
    name: "うつわ商店",
    industry: "EC・小売",
    area: "大阪・リモート可",
    work: "EC運営・商品企画の補助",
    hours: "週8h〜",
    wage: "時給1,150円",
    note: "ものづくり・企画が好きな人向け",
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

  console.log(`seeded: ${COMPANIES.length} companies`);
  console.log(
    "動作確認用の先輩・後輩を入れるには `npm run db:seed:demo` を実行してください。",
  );
  console.log(
    "公開するデータベースでは実行しないでください(URLが推測できる形になっています)。",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
