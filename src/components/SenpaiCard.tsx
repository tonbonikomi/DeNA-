"use client";

import { useState } from "react";

import { ApplicationBadge } from "@/components/StatusBadge";
import { CopyBlock } from "@/components/CopyBlock";
import { Field } from "@/components/Field";
import { TrustBadges } from "@/components/TrustBadges";
import type { ApplicationDTO, CandidateDTO } from "@/lib/dto";
import { buildQuestionsMessage, initial, orPlaceholder } from "@/lib/format";

interface SenpaiCardProps {
  candidate: CandidateDTO;
  /** すでに申し込み済みならその1件。カードは申し込み結果の表示に切り替わる。 */
  application: ApplicationDTO | undefined;
  onApply: (input: {
    senpaiId: string;
    wantToKnow: string;
    giveBack: string;
  }) => Promise<void>;
  busy: boolean;
}

/**
 * 候補の先輩1人ぶん。
 *
 * 上から「なぜこの人か」→「共通点とつながり」→「この人に聞けること」→
 * 「お願い」→「申し込み」の順。企業の情報は最後に小さく置く。
 * 学生が選ぶ軸は会社ではなく人だ、という並びをそのまま形にしている。
 */
export function SenpaiCard({
  candidate,
  application,
  onApply,
  busy,
}: SenpaiCardProps) {
  const { senpai } = candidate;
  const [open, setOpen] = useState(false);
  const [wantToKnow, setWantToKnow] = useState(candidate.questions.join(" / "));
  const [giveBack, setGiveBack] = useState("");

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
        <span className="chip bg-line text-sub">候補 {candidate.rank}</span>
      </div>

      <div className="flex flex-col gap-4 px-4 py-4">
        <TrustBadges
          traits={candidate.traits}
          connection={candidate.connection}
          degree={candidate.degree}
        />

        <div>
          <h3 className="section-label">なぜこの人か</h3>
          <p className="mt-1 text-sm leading-relaxed">{candidate.reason}</p>
        </div>

        {senpai.headline && (
          <p className="rounded-xl bg-panel-muted px-3 py-2 text-[13px] leading-relaxed text-sub">
            「{senpai.headline}」
          </p>
        )}

        <div>
          <h3 className="section-label">この人にこそ聞けること</h3>
          <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-[13px] leading-relaxed">
            {candidate.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-sub">
            調べれば分かることは入れていません。選考が実際どうだったか、
            続けられている理由など、この先輩しか知らない話に寄せています。
          </p>
        </div>

        <div className="rounded-xl border border-green/30 bg-green-pale px-3 py-2.5">
          <h3 className="text-[11px] font-bold text-green-dark">
            この先輩の「お願い」
          </h3>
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
              disabled={busy}
            />
            <Field
              label={`「${orPlaceholder(senpai.wantBack, "特になし")}」に対して返せること(任意)`}
              value={giveBack}
              onChange={setGiveBack}
              maxLength={200}
              placeholder="例: 後輩3人に声かけてみます"
              disabled={busy}
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="btn-primary"
                disabled={busy || wantToKnow.trim().length === 0}
              >
                {busy ? "送信中…" : "この先輩に申し込む"}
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
            この先輩に申し込む
          </button>
        )}

        <CopyBlock
          label="そのまま送れる申し込み文(DMで直接送る場合)"
          text={[candidate.dmDraft, "", buildQuestionsMessage(candidate.questions)]
            .join("\n")
            .trim()}
        />

        <details className="text-xs text-sub">
          <summary className="cursor-pointer font-bold">
            インターン先の情報を見る
          </summary>
          <dl className="mt-2 flex flex-col gap-1 leading-relaxed">
            <div>
              <dt className="inline font-bold">会社: </dt>
              <dd className="inline">{senpai.company.name}</dd>
            </div>
            <div>
              <dt className="inline font-bold">勤務地: </dt>
              <dd className="inline">{senpai.company.area}</dd>
            </div>
            <div>
              <dt className="inline font-bold">仕事: </dt>
              <dd className="inline">{senpai.company.work}</dd>
            </div>
            <div>
              <dt className="inline font-bold">時給: </dt>
              <dd className="inline">{senpai.company.wage}</dd>
            </div>
            <div>
              <dt className="inline font-bold">選考の実際: </dt>
              <dd className="inline">
                {orPlaceholder(senpai.selection, "(本人に聞いてみてください)")}
              </dd>
            </div>
          </dl>
        </details>
      </div>
    </article>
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
          先輩の返事を待っています。承認されると、この画面に日程が出ます。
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
          ほかの候補にも申し込めます。
        </p>
      )}
      {application.status === "MET" && (
        <p className="mt-2 text-[13px] leading-relaxed">面談おつかれさまでした。</p>
      )}
    </div>
  );
}
