"use client";

import { useState } from "react";

import { CopyBlock } from "@/components/CopyBlock";
import { Field } from "@/components/Field";
import { ApplicationBadge } from "@/components/StatusBadge";
import { TrustBadges } from "@/components/TrustBadges";
import type { ApplicationDTO, SenpaiListItemDTO } from "@/lib/dto";
import { buildApplicationDraft, initial, orPlaceholder } from "@/lib/format";
import { DEGREE_FRIEND } from "@/lib/graph";

interface SenpaiCardProps {
  item: SenpaiListItemDTO;
  juniorName: string;
  /** マイページに入っている「いま聞きたいこと」。申し込み欄の初期値になる。 */
  defaultWantToKnow: string;
  /** すでに申し込み済みならその1件。カードは結果の表示に切り替わる。 */
  application: ApplicationDTO | undefined;
  onApply: (input: {
    senpaiId: string;
    wantToKnow: string;
    giveBack: string;
  }) => Promise<void>;
  busy: boolean;
}

/**
 * 一覧に並ぶ先輩1人ぶん。
 *
 * 上から「誰か」→「共通点とつながり」→「お願い」→「申し込み」の順。
 * 会社の情報は畳んで最後に置く。学生が選ぶ軸は会社ではなく人だという
 * 並びを、そのまま形にしている。
 */
export function SenpaiCard({
  item,
  juniorName,
  defaultWantToKnow,
  application,
  onApply,
  busy,
}: SenpaiCardProps) {
  const { senpai } = item;
  const [open, setOpen] = useState(false);
  const [wantToKnow, setWantToKnow] = useState(defaultWantToKnow);
  const [giveBack, setGiveBack] = useState("");

  const draft = buildApplicationDraft({
    juniorName,
    senpaiName: senpai.name,
    traits: item.traits,
    mutuals: item.mutuals,
    isFriend: item.degree === DEGREE_FRIEND,
    canTell: senpai.canTell,
    wantToKnow,
    giveBack,
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    await onApply({ senpaiId: senpai.id, wantToKnow, giveBack });
  };

  return (
    <article className="card overflow-hidden">
      <div className="flex items-start gap-3 border-b border-line bg-panel-muted px-4 py-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-green text-lg font-black text-white"
        >
          {initial(senpai.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-black">
            {senpai.name}
            <span className="ml-2 text-xs font-bold text-sub">
              {[senpai.university, senpai.faculty, senpai.grade]
                .filter(Boolean)
                .join(" ")}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-sub">
            {senpai.company.name} / {orPlaceholder(senpai.role, "職種未記入")} /{" "}
            {orPlaceholder(senpai.weeklyHours, "稼働未記入")}
          </p>
        </div>
        <span className="chip bg-line text-sub">あと{senpai.capacity}人</span>
      </div>

      <div className="flex flex-col gap-4 px-4 py-4">
        <TrustBadges
          traits={item.traits}
          connection={item.connection}
          degree={item.degree}
        />

        {senpai.headline && (
          <p className="rounded-xl bg-panel-muted px-3 py-2 text-[13px] leading-relaxed text-sub">
            「{senpai.headline}」
          </p>
        )}

        <div className="rounded-xl border border-green/30 bg-green-pale px-3 py-2.5">
          <h3 className="text-[11px] font-bold text-green-dark">お願い</h3>
          <p className="mt-1 text-[13px] leading-relaxed">
            <strong>話せること:</strong> {orPlaceholder(senpai.canTell, "(未記入)")}
          </p>
          <p className="mt-1 text-[13px] leading-relaxed">
            <strong>かわりにお願いしたいこと:</strong>{" "}
            {orPlaceholder(senpai.wantBack, "特になし")}
          </p>
        </div>

        {application ? (
          <AppliedState application={application} />
        ) : open ? (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <Field
              label="聞きたいこと(先輩に届きます・必須)"
              value={wantToKnow}
              onChange={setWantToKnow}
              multiline
              rows={3}
              maxLength={500}
              placeholder="例: 選考どうでしたか?サークルと両立できてますか?"
              disabled={busy}
            />
            <Field
              label={`「${orPlaceholder(senpai.wantBack, "特になし")}」に返せること(任意)`}
              value={giveBack}
              onChange={setGiveBack}
              maxLength={200}
              placeholder="例: 同じ学部の友達3人に声かけてみます"
              disabled={busy}
            />
            <CopyBlock label="送られる文面(このまま届きます)" text={draft} />
            <div className="flex gap-2">
              <button
                type="submit"
                className="btn-primary"
                disabled={busy || wantToKnow.trim().length === 0}
              >
                {busy ? "送信中…" : "この内容で申し込む"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                閉じる
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            この先輩に話を聞く
          </button>
        )}

        <details className="text-xs text-sub">
          <summary className="cursor-pointer font-bold">
            この先輩のインターンをもっと見る
          </summary>
          <dl className="mt-2 flex flex-col gap-1 leading-relaxed">
            <Row label="選考の実際" value={senpai.selection} fallback="(本人に聞いてみてください)" />
            <Row label="始めた時期" value={senpai.since} />
            <Row label="会社" value={senpai.company.name} />
            <Row label="業界" value={senpai.company.industry} />
            <Row label="勤務地" value={senpai.company.area} />
            <Row label="仕事" value={senpai.company.work} />
            <Row label="時給" value={senpai.company.wage} />
          </dl>
        </details>
      </div>
    </article>
  );
}

function Row({
  label,
  value,
  fallback,
}: {
  label: string;
  value: string;
  fallback?: string;
}) {
  return (
    <div>
      <dt className="inline font-bold">{label}: </dt>
      <dd className="inline">{orPlaceholder(value, fallback)}</dd>
    </div>
  );
}

function AppliedState({ application }: { application: ApplicationDTO }) {
  return (
    <div className="rounded-xl border border-line bg-panel-muted px-3 py-3">
      <div className="flex items-center gap-2">
        <ApplicationBadge status={application.status} />
        <span className="text-xs text-sub">
          {new Date(application.createdAt).toLocaleString("ja-JP")} に申し込み
        </span>
      </div>
      {application.status === "PENDING" && (
        <p className="mt-2 text-[13px] leading-relaxed">
          先輩の返事を待っています。承認されると、ここに日程が出ます。
        </p>
      )}
      {application.status === "ACCEPTED" && (
        <p className="mt-2 text-[13px] leading-relaxed">
          <strong>{application.chosenSlot}</strong> で確定しました。
          {application.senpaiReply && `「${application.senpaiReply}」`}
        </p>
      )}
      {application.status === "DECLINED" && (
        <p className="mt-2 text-[13px] leading-relaxed text-sub">
          今回は見送りになりました。
          {application.senpaiReply && `「${application.senpaiReply}」`}
          ほかの先輩にも申し込めます。
        </p>
      )}
      {application.status === "MET" && (
        <p className="mt-2 text-[13px] leading-relaxed">面談おつかれさまでした。</p>
      )}
    </div>
  );
}
