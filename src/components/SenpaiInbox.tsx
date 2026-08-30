"use client";

import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { ApplicationBadge } from "@/components/StatusBadge";
import { apiFetch, toMessage } from "@/lib/client";
import type { ApplicationDTO, SenpaiDTO } from "@/lib/dto";
import { orPlaceholder } from "@/lib/format";

interface SenpaiInboxProps {
  token: string;
  initialSenpai: SenpaiDTO;
  initialApplications: ApplicationDTO[];
}

/**
 * 先輩の受付箱。
 *
 * 先輩がここでやることは1件につき1つだけ ―― 日程を選ぶか、見送るか。
 * 日程は申し込み時に確定済みの候補から選ぶので、往復のやりとりが要らない。
 */
export function SenpaiInbox({
  token,
  initialSenpai,
  initialApplications,
}: SenpaiInboxProps) {
  const [senpai, setSenpai] = useState(initialSenpai);
  const [applications, setApplications] = useState(initialApplications);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const pending = applications.filter((a) => a.status === "PENDING");
  const done = applications.filter((a) => a.status !== "PENDING");

  const decide = async (
    id: string,
    body: { status: "ACCEPTED" | "DECLINED" | "MET"; chosenSlot?: string; senpaiReply?: string },
  ) => {
    setBusyId(id);
    setError("");
    try {
      const { application } = await apiFetch<{ application: ApplicationDTO }>(
        `/api/senpai/${token}/applications/${id}`,
        { method: "PATCH", body: JSON.stringify(body) },
      );
      setApplications((current) =>
        current.map((item) => (item.id === application.id ? application : item)),
      );
      if (body.status === "ACCEPTED") {
        setSenpai((current) => ({
          ...current,
          capacity: Math.max(0, current.capacity - 1),
        }));
      }
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  const toggleAccepting = async () => {
    setBusyId("profile");
    setError("");
    try {
      const result = await apiFetch<{ senpai: SenpaiDTO }>(`/api/senpai/${token}`, {
        method: "PATCH",
        body: JSON.stringify({ accepting: !senpai.accepting }),
      });
      setSenpai(result.senpai);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-lg font-black">
            {senpai.name}さんの受付箱
          </h1>
          <span className={`chip ${senpai.accepting ? "bg-green text-white" : "bg-line text-sub"}`}>
            {senpai.accepting ? "受付中" : "受付停止中"}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-sub">
          {senpai.company.name} / {orPlaceholder(senpai.role, "職種未記入")}
          ・今月あと <strong className="text-ink">{senpai.capacity}人</strong> まで
          {senpai.capacity === 0 && "(候補には出ません)"}
        </p>
        <button
          type="button"
          className="btn mt-3"
          onClick={toggleAccepting}
          disabled={busyId === "profile"}
        >
          {senpai.accepting ? "受付を止める" : "受付を再開する"}
        </button>
      </section>

      <ErrorBanner message={error} />

      <section className="flex flex-col gap-3">
        <h2 className="section-label">返事待ち {pending.length}件</h2>
        {pending.length === 0 ? (
          <p className="card px-4 py-6 text-center text-sm text-sub">
            いま返事待ちの申し込みはありません。
          </p>
        ) : (
          pending.map((application) => (
            <PendingCard
              key={application.id}
              application={application}
              busy={busyId === application.id}
              onDecide={decide}
            />
          ))
        )}
      </section>

      {done.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="section-label">対応済み {done.length}件</h2>
          {done.map((application) => (
            <div key={application.id} className="card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <ApplicationBadge status={application.status} />
                <span className="text-sm font-bold">
                  {application.from?.name ?? "後輩"}さん
                </span>
                {application.chosenSlot && (
                  <span className="text-xs text-sub">{application.chosenSlot}</span>
                )}
                {application.status === "ACCEPTED" && (
                  <button
                    type="button"
                    className="btn-ghost ml-auto"
                    disabled={busyId === application.id}
                    onClick={() => decide(application.id, { status: "MET" })}
                  >
                    面談済みにする
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sub">
                {application.wantToKnow}
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function PendingCard({
  application,
  busy,
  onDecide,
}: {
  application: ApplicationDTO;
  busy: boolean;
  onDecide: (
    id: string,
    body: { status: "ACCEPTED" | "DECLINED" | "MET"; chosenSlot?: string; senpaiReply?: string },
  ) => Promise<void>;
}) {
  const [slot, setSlot] = useState(application.slots[0] ?? "");
  const [reply, setReply] = useState("");
  const from = application.from;

  return (
    <article className="card overflow-hidden">
      <div className="card-header">
        <div>
          <p className="font-display text-base font-black">
            {from?.name ?? "後輩"}さん
          </p>
          <p className="text-[11px] text-sub">
            {[from?.university, from?.faculty, from?.grade].filter(Boolean).join(" ") ||
              "属性は未記入"}
          </p>
        </div>
        <span className="text-[11px] text-sub">
          {new Date(application.createdAt).toLocaleString("ja-JP")}
        </span>
      </div>

      <div className="flex flex-col gap-3 px-4 py-3">
        <div>
          <h3 className="section-label">聞きたいこと</h3>
          <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-wrap">
            {application.wantToKnow}
          </p>
        </div>

        {application.giveBack && (
          <div className="rounded-xl border border-green/30 bg-green-pale px-3 py-2">
            <h3 className="text-[11px] font-bold text-green-dark">
              あなたの「お願い」への返事
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed">{application.giveBack}</p>
          </div>
        )}

        {from && (
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-sub">
            <div>
              <dt className="inline font-bold">サークル: </dt>
              <dd className="inline">{orPlaceholder(from.circle)}</dd>
            </div>
            <div>
              <dt className="inline font-bold">バイト: </dt>
              <dd className="inline">{orPlaceholder(from.baito)}</dd>
            </div>
            <div>
              <dt className="inline font-bold">使える時間: </dt>
              <dd className="inline">{orPlaceholder(from.freeTime)}</dd>
            </div>
          </dl>
        )}

        <div>
          <label className="field-label" htmlFor={`slot-${application.id}`}>
            会える日程を1つ選ぶ
          </label>
          <select
            id={`slot-${application.id}`}
            className="field-input"
            value={slot}
            disabled={busy || application.slots.length === 0}
            onChange={(event) => setSlot(event.target.value)}
          >
            {application.slots.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor={`reply-${application.id}`}>
            ひとこと(任意)
          </label>
          <input
            id={`reply-${application.id}`}
            className="field-input"
            value={reply}
            maxLength={200}
            disabled={busy}
            placeholder="15分だけなら全然大丈夫〜"
            onChange={(event) => setReply(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={busy || !slot}
            onClick={() =>
              onDecide(application.id, {
                status: "ACCEPTED",
                chosenSlot: slot,
                senpaiReply: reply,
              })
            }
          >
            {busy ? "送信中…" : "この日程で受ける"}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() =>
              onDecide(application.id, { status: "DECLINED", senpaiReply: reply })
            }
          >
            今回は見送る
          </button>
        </div>
      </div>
    </article>
  );
}
