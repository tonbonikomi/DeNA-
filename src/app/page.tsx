import Link from "next/link";

import { JuniorForm } from "@/components/JuniorForm";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { initial } from "@/lib/format";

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
          インターンの話は、
          <br />
          <span className="text-green">実際にやってる友達の友達</span>に聞く。
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          求人サイトは情報が多すぎて、どれが自分に効くのか分かりません。
          ここでは、あなたと属性の近い先輩を
          <strong className="text-ink">多くても3人だけ</strong>
          出します。全員、いま実際にインターンをしている学生です。
        </p>
        <ul className="mt-4 flex flex-col gap-1.5 text-[13px] leading-relaxed">
          <li>・同じ学部/サークル/バイトなど、共通点を必ず示します</li>
          <li>・共通の友達がいれば、その名前も出します</li>
          <li>・「この人にこそ聞ける質問」まで用意します</li>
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
                {senpai.company.name} / {senpai.role || "インターン中"}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-sub">
            名前は、あなたと近いと判断された場合だけ出ます。
          </p>
        </section>
      )}

      <JuniorForm />

      <p className="mt-8 text-center text-xs text-sub">
        自分がインターンしている側なら{" "}
        <Link href="/senpai" className="font-bold text-green-dark underline">
          先輩として登録する
        </Link>
      </p>
    </main>
  );
}
