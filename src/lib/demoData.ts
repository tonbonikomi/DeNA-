import type { CompanyDTO, SenpaiDTO } from "./dto";

/**
 * GitHub Pages に置く静的デモ用の初期データ。
 *
 * サーバーを持たない代わりに、先輩プールをここに固定で持つ。
 * 中身は `prisma/seed.ts` と `prisma/seed-demo.ts` に合わせてあり、
 * どちらかを直したらもう一方も直すこと(共有できるのは型だけ)。
 */

const COMPANIES: CompanyDTO[] = [
  {
    id: "anchor",
    slug: "anchor",
    name: "Anchor.",
    industry: "マーケティング",
    area: "京都・リモート可",
    work: "SNSマーケ・学生向け企画",
    hours: "週8h〜",
    wage: "時給1,200円",
    note: "未経験前提。京大生インターン多数",
    active: true,
  },
  {
    id: "career-tsugumi",
    slug: "career-tsugumi",
    name: "キャリアつぐみ",
    industry: "人材",
    area: "フルリモート",
    work: "キャリア面談の運営サポート",
    hours: "週6h〜",
    wage: "時給1,100円",
    note: "就活の情報が自然に集まる",
    active: true,
  },
  {
    id: "kotonoha-saas",
    slug: "kotonoha-saas",
    name: "コトノハSaaS",
    industry: "IT・SaaS",
    area: "京都・リモート可",
    work: "カスタマーサクセス補助",
    hours: "週10h〜",
    wage: "時給1,300円",
    note: "コツコツ型。IT職種に興味がある人向け",
    active: true,
  },
  {
    id: "manabiba",
    slug: "manabiba",
    name: "まなびば",
    industry: "教育",
    area: "大阪・週1出社",
    work: "教育系スタートアップの営業同行",
    hours: "週6h〜",
    wage: "時給1,150円",
    note: "人と話すのが好きな人向け",
    active: true,
  },
];

export const DEMO_COMPANIES = COMPANIES;

function company(id: string): CompanyDTO {
  const found = COMPANIES.find((c) => c.id === id);
  if (!found) throw new Error(`unknown demo company: ${id}`);
  return found;
}

export interface DemoSenpai extends SenpaiDTO {
  /** つながりの計算に使う。画面には出さない。 */
  friends: string[];
}

export const DEMO_SENPAIS: DemoSenpai[] = [
  {
    id: "s-mikami",
    slug: "s-mikami",
    name: "三上",
    university: "京都大学",
    faculty: "経済学部",
    grade: "4回生",
    circle: "テニスサークル",
    baito: "塾講師",
    company: company("anchor"),
    role: "SNSマーケ",
    since: "2回の春から",
    weeklyHours: "週10h",
    selection: "面接1回だけ。志望動機より、週に何時間動けるかを聞かれた",
    headline: "意識高くないけど2年続いてます",
    canTell: "サークルとの両立の仕方、実際の1週間の使い方",
    wantBack: "よかったら同じ学部の友達にも紹介してほしい",
    accepting: true,
    capacity: 2,
    friends: ["まなみ", "大河内", "さくら"],
  },
  {
    id: "s-sakura",
    slug: "s-sakura",
    name: "さくら",
    university: "京都大学",
    faculty: "文学部",
    grade: "3回生",
    circle: "軽音サークル",
    baito: "カフェ",
    company: company("career-tsugumi"),
    role: "キャリア面談の運営",
    since: "3回の春から",
    weeklyHours: "週6h",
    selection: "面接なし。1時間の面談で「まず1ヶ月やってみる?」と言われた",
    headline: "週6hでも十分やれてます",
    canTell: "文系でも入れるインターンの探し方、辞めどきの決め方",
    wantBack: "",
    accepting: true,
    capacity: 2,
    friends: ["まなみ", "三上"],
  },
  {
    id: "s-okouchi",
    slug: "s-okouchi",
    name: "大河内",
    university: "京都大学",
    faculty: "工学部",
    grade: "3回生",
    circle: "サッカー部",
    baito: "飲食",
    company: company("kotonoha-saas"),
    role: "カスタマーサクセス補助",
    since: "2回の秋から",
    weeklyHours: "週12h",
    selection: "エントリーシートあり。書くのは大変だったが面接は雑談だった",
    headline: "部活と両立してます",
    canTell: "体育会と両立するときの時間の作り方、リモートの実際",
    wantBack: "部活の後輩にも声をかけてくれると嬉しい",
    accepting: true,
    capacity: 2,
    friends: ["三上", "ゆうた"],
  },
  {
    id: "s-hazuki",
    slug: "s-hazuki",
    name: "葉月",
    university: "同志社大学",
    faculty: "商学部",
    grade: "3回生",
    circle: "テニスサークル",
    baito: "アパレル",
    company: company("manabiba"),
    role: "営業同行",
    since: "3回の夏から",
    weeklyHours: "週6h",
    selection: "面接2回。1回目は雑談、2回目に「何がしたいか」を聞かれた",
    headline: "他大でも普通に受かりました",
    canTell: "京大以外の学生がどう探したか、面接で聞かれたこと",
    wantBack: "感想だけ後で教えてほしい",
    accepting: true,
    capacity: 1,
    friends: ["さくら"],
  },
];

/** 後輩フォームのプレースホルダに使う、埋めてある状態の例。 */
export const DEMO_JUNIOR_EXAMPLE = {
  name: "まなみ",
  university: "京都大学",
  faculty: "経済学部",
  grade: "3回生",
  circle: "テニサー 週2",
  baito: "塾講師 週3",
  freeTime: "週8時間くらい",
  wantToKnow: "サークルと両立できる?そもそも何するの?",
  friends: "三上, さくら",
};
