import Link from "next/link";

import { SetupRequired } from "@/components/SetupRequired";
import { StatusBadge } from "@/components/StatusBadge";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";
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
    const [consultations, senpais, stats] = await Promise.all([
      prisma.consultation.findMany({
        include: consultationInclude,
        orderBy: { updatedAt: "desc" },
        take: 50,
      }),
      prisma.senpai.findMany({
        include: { company: true, _count: { select: { applications: true } } },
        orderBy: [{ accepting: "desc" }, { createdAt: "desc" }],
      }),
      prisma.application.groupBy({ by: ["status"], _count: true }),
    ]);
    return { consultations, senpais, stats };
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
            企業プールを編集
          </Link>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {(
            ["PENDING", "ACCEPTED", "DECLINED", "MET"] as ApplicationStatus[]
          ).map((status) => (
            <li key={status} className="card px-3 py-2 text-xs">
              <span className="text-sub">{APPLICATION_STATUS_LABELS[status]}</span>{" "}
              <strong className="font-display text-base">
                {counts.get(status) ?? 0}
              </strong>
            </li>
          ))}
        </ul>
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
                  className={`chip ${senpai.accepting && senpai.capacity > 0 ? "bg-green text-white" : "bg-line text-sub"}`}
                >
                  {senpai.accepting
                    ? `あと${senpai.capacity}人`
                    : "受付停止中"}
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
        <h2 className="section-label">相談 {data.consultations.length}件</h2>
        <div className="flex flex-col gap-2">
          {data.consultations.map((row) => {
            const consultation = toConsultationDTO(row);
            return (
              <div key={consultation.id} className="card px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{consultation.studentName}</span>
                  <StatusBadge status={consultation.status} />
                  <span className="text-xs text-sub">
                    候補 {consultation.latestRun?.candidates.length ?? 0}人 / 申し込み{" "}
                    {consultation.applications.length}件
                  </span>
                  <span className="ml-auto text-[11px] text-sub">
                    {new Date(consultation.updatedAt).toLocaleString("ja-JP")}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-sub">
                  {consultation.wantToKnow}
                </p>
                <p className="mt-1 font-mono text-[11px] break-all text-sub select-all">
                  /r/{consultation.token}
                </p>
              </div>
            );
          })}
          {data.consultations.length === 0 && (
            <p className="card px-4 py-6 text-center text-sm text-sub">
              まだ相談が届いていません。
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
