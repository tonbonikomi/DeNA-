import Link from "next/link";

import { SetupRequired } from "@/components/SetupRequired";
import { ApplicationBadge } from "@/components/StatusBadge";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { juniorInclude, toJuniorDTO } from "@/lib/dto";
import { orPlaceholder } from "@/lib/format";
import { APPLICATION_STATUS_LABELS, type ApplicationStatus } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

/**
 * 運営コンソール。CONSOLE_PASSWORD による Basic 認証の内側。
 *
 * ここでしかできないのは2つ。先輩の受付箱リンクの再発行と、
 * 「申し込んだのに誰も返事していない」の発見。運用が破綻するのはこの2点だけ。
 */
export default async function AdminPage() {
  const data = await loadOrNullIfNotSetUp(async () => {
    const [juniors, senpais, stats] = await Promise.all([
      prisma.junior.findMany({
        include: juniorInclude,
        orderBy: { updatedAt: "desc" },
        take: 50,
      }),
      prisma.senpai.findMany({
        include: { company: true, _count: { select: { applications: true } } },
        orderBy: [{ accepting: "desc" }, { createdAt: "desc" }],
      }),
      prisma.application.groupBy({ by: ["status"], _count: true }),
    ]);
    return { juniors, senpais, stats };
  });

  if (data === null) return <SetupRequired />;

  const counts = new Map(
    data.stats.map((row) => [row.status as ApplicationStatus, row._count]),
  );

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-lg font-black">運営コンソール</h1>
          <Link href="/admin/companies" className="btn">
            インターン先マスタを編集
          </Link>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {(["PENDING", "ACCEPTED", "DECLINED", "MET"] as ApplicationStatus[]).map(
            (status) => (
              <li key={status} className="card px-3 py-2 text-xs">
                <span className="text-sub">{APPLICATION_STATUS_LABELS[status]}</span>{" "}
                <strong className="font-display text-base">
                  {counts.get(status) ?? 0}
                </strong>
              </li>
            ),
          )}
        </ul>
        {(counts.get("PENDING") ?? 0) > 0 && (
          <p className="mt-2 text-xs leading-relaxed text-sub">
            返事待ちが残っています。長く止まっている先輩には、受付箱のリンクを
            送り直してください。
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-label">先輩 {data.senpais.length}人</h2>
        <p className="text-xs leading-relaxed text-sub">
          受付箱のリンクは先輩本人しか持っていません。無くしたと連絡があったら、
          ここからコピーして本人に送り直してください。
        </p>
        <div className="flex flex-col gap-2">
          {data.senpais.map((senpai) => (
            <div key={senpai.id} className="card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{senpai.name}</span>
                <span className="text-xs text-sub">
                  {senpai.company.name} / {orPlaceholder(senpai.role, "職種未記入")}
                </span>
                <span
                  className={`chip ${
                    senpai.accepting && senpai.capacity > 0
                      ? "bg-green text-white"
                      : "bg-line text-sub"
                  }`}
                >
                  {senpai.accepting ? `あと${senpai.capacity}人` : "受付停止中"}
                </span>
                <span className="ml-auto text-xs text-sub">
                  申し込み {senpai._count.applications}件
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] break-all text-sub select-all">
                /senpai/{senpai.token}
              </p>
            </div>
          ))}
          {data.senpais.length === 0 && (
            <p className="card px-4 py-6 text-center text-sm text-sub">
              まだ先輩が登録されていません。
            </p>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-label">後輩 {data.juniors.length}人</h2>
        <div className="flex flex-col gap-2">
          {data.juniors.map((row) => {
            const junior = toJuniorDTO(row);
            return (
              <div key={junior.id} className="card px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{junior.name}</span>
                  <span className="text-xs text-sub">
                    {[junior.university, junior.faculty, junior.grade]
                      .filter(Boolean)
                      .join(" ") || "属性は未記入"}
                  </span>
                  <span className="ml-auto text-[11px] text-sub">
                    {new Date(junior.updatedAt).toLocaleString("ja-JP")}
                  </span>
                </div>
                {junior.applications.length > 0 ? (
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {junior.applications.map((application) => (
                      <li key={application.id} className="flex items-center gap-1">
                        <ApplicationBadge status={application.status} />
                        <span className="text-[11px] text-sub">
                          {application.senpai.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-[11px] text-sub">まだ申し込みなし</p>
                )}
                <p className="mt-1 font-mono text-[11px] break-all text-sub select-all">
                  /u/{junior.token}
                </p>
              </div>
            );
          })}
          {data.juniors.length === 0 && (
            <p className="card px-4 py-6 text-center text-sm text-sub">
              まだ後輩が登録されていません。
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
