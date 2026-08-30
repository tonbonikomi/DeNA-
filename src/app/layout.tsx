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
  title: "ひとことインターン — 相談役コンソール",
  description:
    "後輩から届いた「ちょっと興味ある」に、候補1社ぶんの返信文で返すための裏側の画面。",
  robots: { index: false, follow: false },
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
            相談役コンソール — 学生には見えない裏側の画面
          </span>
          <nav className="ml-auto flex items-center gap-4 text-xs">
            <Link href="/" className="opacity-75 hover:opacity-100">
              相談
            </Link>
            <Link href="/companies" className="opacity-75 hover:opacity-100">
              企業プール
            </Link>
          </nav>
        </header>
        {children}
        <footer className="px-4 py-9 text-center text-[11px] text-sub">
          ひとことインターン — 京大マーケティング研究所 2days プロトタイプ(D班)
          <br />
          AIは学生ではなく、相談された側が使う
        </footer>
      </body>
    </html>
  );
}
