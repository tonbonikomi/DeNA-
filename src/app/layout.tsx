import type { Metadata } from "next";
import { Noto_Sans_JP, Zen_Maru_Gothic } from "next/font/google";
import Link from "next/link";

import "@/styles/globals.css";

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
  title: "センパイマッチャー — インターン中の学生に話を聞く",
  description:
    "いま実際に長期インターンをしている学生に、15分だけ話を聞かせてもらうためのマッチングサービス。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className={`${notoSansJP.variable} ${zenMaruGothic.variable}`}>
      <body className="min-h-screen">
        <header className="flex flex-wrap items-baseline gap-3 bg-ink px-5 py-3.5 text-bg">
          <Link href="/" className="font-display text-[17px] font-black">
            センパイマッチャー
          </Link>
          <nav className="ml-auto flex items-center gap-4 text-xs">
            <Link href="/" className="opacity-75 hover:opacity-100">
              話を聞きたい
            </Link>
            <Link href="/senpai" className="opacity-75 hover:opacity-100">
              先輩として登録
            </Link>
            <Link href="/admin" className="opacity-75 hover:opacity-100">
              運営
            </Link>
          </nav>
        </header>
        {children}
        <footer className="px-4 py-9 text-center text-[11px] leading-relaxed text-sub">
          センパイマッチャー
          <br />
          求人票に出ないことを、やっている人から直接聞く
        </footer>
      </body>
    </html>
  );
}
