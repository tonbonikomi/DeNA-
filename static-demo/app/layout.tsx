import type { Metadata } from "next";
import { Noto_Sans_JP, Zen_Maru_Gothic } from "next/font/google";

import "@/styles/globals.css";

// next/font がビルド時にダウンロードして自前で配信する。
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
  title: "センパイマッチャー（デモ）",
  description:
    "いま実際に長期インターンをしている学生に話を聞くマッチングサービスのデモ。入力した内容はブラウザの中だけに保存されます。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className={`${notoSansJP.variable} ${zenMaruGothic.variable}`}>
      <body className="min-h-screen">
        <header className="flex flex-wrap items-baseline gap-3 bg-ink px-5 py-3.5 text-bg">
          <span className="font-display text-[17px] font-black">
            センパイマッチャー
          </span>
          <span className="text-xs opacity-75">デモ版</span>
          <a
            href="https://github.com/tonbonikomi/DeNA-"
            className="ml-auto text-xs opacity-75 hover:opacity-100"
          >
            ソースコード
          </a>
        </header>
        {children}
        <footer className="px-4 py-9 text-center text-[11px] leading-relaxed text-sub">
          これはデモです。入力内容はこのブラウザの中だけに保存され、他の人には届きません。
          <br />
          本物はサーバーとデータベースの上で動き、申し込みが実際に相手へ届きます。
        </footer>
      </body>
    </html>
  );
}
