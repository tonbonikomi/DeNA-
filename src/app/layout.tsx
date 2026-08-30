import type { Metadata } from "next";
import { Noto_Sans_JP, Zen_Maru_Gothic } from "next/font/google";
import Link from "next/link";

import "./globals.css";

// next/font がビルド時にダウンロードして自前で配信する。
// 外部リクエストが減り、フォント差し替えによるレイアウトシフトも起きない。
const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-noto-sans-jp",
});

const zenMaruGothic = Zen_Maru_Gothic({
  subsets: ["latin"],
  weight: ["700", "900"],
  display: "swap",
  variable: "--font-zen-maru-gothic",
});

export const metadata: Metadata = {
  title: "ひとことインターン — 友達の友達に、インターンの話を聞く",
  description:
    "実際に長期インターンをしている先輩のうち、あなたと属性の近い人だけを3人まで紹介します。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ja"
      className={`${notoSansJP.variable} ${zenMaruGothic.variable}`}
    >
      <body className="min-h-screen">
        <header className="flex flex-wrap items-baseline gap-3 bg-ink px-5 py-3.5 text-bg">
          <Link href="/" className="font-display text-[17px] font-black">
            ひとことインターン
          </Link>
          <span className="text-xs opacity-75">
            友達の友達に、インターンの話を聞く
          </span>
          <nav className="ml-auto flex items-center gap-4 text-xs">
            <Link href="/" className="opacity-75 hover:opacity-100">
              話を聞きたい
            </Link>
            <Link href="/senpai" className="opacity-75 hover:opacity-100">
              先輩として登録
            </Link>
          </nav>
        </header>
        {children}
        <footer className="px-4 py-9 text-center text-[11px] leading-relaxed text-sub">
          ひとことインターン — 京大マーケティング研究所 2days プロトタイプ(D班)
          <br />
          候補を増やさないことが価値。多くても3人しか出しません
        </footer>
      </body>
    </html>
  );
}
