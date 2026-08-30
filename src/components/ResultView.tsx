"use client";

import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { SenpaiCard } from "@/components/SenpaiCard";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch, toMessage } from "@/lib/client";
import type { ApplicationDTO, ConsultationDTO } from "@/lib/dto";

/**
 * 後輩の結果ページ。
 *
 * 一覧を出さないのがこの画面の設計で、出るのは多くても3人。
 * 「情報が多すぎて重みづけできない」を解くのが目的なので、
 * もっと見る・並べ替える・絞り込む、といった導線は意図的に置いていない。
 */
export function ResultView({ initial }: { initial: ConsultationDTO }) {
  const [consultation, setConsultation] = useState(initial);
  const [matching, setMatching] = useState(false);
  const [applyingTo, setApplyingTo] = useState<string | null>(null);
  const [error, setError] = useState("");

  const run = consultation.latestRun;
  const applicationsBySenpai = new Map(
    consultation.applications.map((application) => [
      application.senpai.id,
      application,
    ]),
  );

  const findSenpai = async () => {
    setMatching(true);
    setError("");
    try {
      const { consultation: updated } = await apiFetch<{
        consultation: ConsultationDTO;
      }>(`/api/consultations/${consultation.token}/match`, { method: "POST" });
      setConsultation(updated);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setMatching(false);
    }
  };

  const apply = async (input: {
    senpaiId: string;
    wantToKnow: string;
    giveBack: string;
  }) => {
    setApplyingTo(input.senpaiId);
    setError("");
    try {
      const { application } = await apiFetch<{ application: ApplicationDTO }>(
        `/api/consultations/${consultation.token}/applications`,
        { method: "POST", body: JSON.stringify(input) },
      );
      setConsultation((current) => ({
        ...current,
        status: current.status === "NEW" || current.status === "MATCHED"
          ? "APPLIED"
          : current.status,
        applications: [application, ...current.applications],
      }));
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setApplyingTo(null);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-lg font-black">
            {consultation.studentName}さんの結果
          </h1>
          <StatusBadge status={consultation.status} />
        </div>
        <p className="mt-2 rounded-xl bg-panel-muted px-3 py-2 text-[13px] leading-relaxed">
          <span className="font-bold text-sub">聞きたいこと: </span>
          {consultation.wantToKnow}
        </p>
        <p className="mt-3 text-[11px] leading-relaxed text-sub">
          このページのURLがあなたの控えです。ブックマークしておいてください。
          先輩から返事が来ると、ここに日程が出ます。
        </p>
      </section>

      <ErrorBanner message={error} />

      {!run && (
        <section className="card flex flex-col gap-3 p-4">
          <p className="text-sm leading-relaxed">
            まだ候補を出していません。あなたと属性の近い先輩を、
            <strong>多くても3人だけ</strong>選びます。
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={findSenpai}
            disabled={matching}
          >
            {matching ? "さがしています…(20秒ほど)" : "話を聞ける先輩をさがす"}
          </button>
        </section>
      )}

      {run && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-label">
              あなたに近い先輩 {run.candidates.length}人
            </h2>
            <button
              type="button"
              className="btn"
              onClick={findSenpai}
              disabled={matching}
            >
              {matching ? "さがし直しています…" : "別の先輩をさがし直す"}
            </button>
          </div>

          {run.caution && (
            <p className="rounded-xl border border-yellow/50 bg-yellow/15 px-3 py-2 text-[13px] leading-relaxed">
              {run.caution}
            </p>
          )}

          <div className="flex flex-col gap-5">
            {run.candidates.map((candidate) => (
              <SenpaiCard
                key={candidate.id}
                candidate={candidate}
                application={applicationsBySenpai.get(candidate.senpai.id)}
                onApply={apply}
                busy={applyingTo === candidate.senpai.id}
              />
            ))}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-sub">
            候補が少なく感じても、増やしません。
            <br />
            選べる状態にすることより、迷わず1人に会えることを優先しています。
          </p>
        </>
      )}
    </div>
  );
}
