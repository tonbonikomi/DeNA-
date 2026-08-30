import Link from "next/link";

import { JuniorForm } from "@/components/JuniorForm";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { initial, orPlaceholder } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const senpais = await loadOrNullIfNotSetUp(() =>
    prisma.senpai.findMany({
      where: { accepting: true, capacity: { gt: 0 } },
      include: { company: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  );

  if (senpais === null) return <SetupRequired />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <section className="mb-8">
        <h1 className="font-display text-2xl leading-snug font-black">
          長期インターンの話は、
          <br />
          <span className="text-green">やってる学生に直接聞く。</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          センパイマッチャーは、いま実際に長期インターンをしている学生（先輩）に、
          15分だけ話を聞かせてもらうためのサービスです。求人サイトでも口コミサイトでもなく、
          <strong className="text-ink">人に会うところまで運ぶ</strong>のが役目です。
        </p>
        <ul className="mt-4 flex flex-col gap-1.5 text-[13px] leading-relaxed">
          <li>・一覧は「自分に近い順」に並びます（同じ学部/サークル/バイト、共通の友達）</li>
          <li>・先輩は「話せること」と「かわりにお願いしたいこと」を先に出しています</li>
          <li>・申し込むと日程候補まで一緒に届くので、日程調整の往復がありません</li>
        </ul>
      </section>

      {senpais.length > 0 && (
        <section className="card mb-8 px-4 py-3">
          <h2 className="section-label">いま話を聞ける先輩({senpais.length}人)</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {senpais.map((senpai) => (
              <li
                key={senpai.id}
                className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px]"
              >
                <span
                  aria-hidden
                  className="grid size-5 place-items-center rounded-full bg-green text-[10px] font-black text-white"
                >
                  {initial(senpai.name)}
                </span>
                {senpai.company.name} / {orPlaceholder(senpai.role, "インターン中")}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-sub">
            名前とプロフィールは、登録すると見られます。
          </p>
        </section>
      )}

      <JuniorForm />

      <p className="mt-8 text-center text-xs leading-relaxed text-sub">
        自分がインターンしている側なら{" "}
        <Link href="/senpai" className="font-bold text-green-dark underline">
          先輩として登録する
        </Link>
        <br />
        運営の方は{" "}
        <Link href="/admin" className="font-bold text-green-dark underline">
          運営コンソール
        </Link>
      </p>
    </main>
  );
}
