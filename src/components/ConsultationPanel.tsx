"use client";

import { useMemo, useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { MatchResultView } from "@/components/MatchResultView";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch, toMessage } from "@/lib/client";
import type { ConsultationDTO } from "@/lib/dto";
import { initial } from "@/lib/format";
import {
  CONSULTATION_STATUSES,
  STATUS_LABELS,
  type ConsultationStatus,
} from "@/lib/schemas";

/** 3問+メモ。相談役が手で書き換える部分だけを持つ。 */
type Draft = Pick<
  ConsultationDTO,
  "studentName" | "studentMeta" | "dmText" | "circle" | "baito" | "freeTime" | "memo"
>;

function toDraft(consultation: ConsultationDTO): Draft {
  return {
    studentName: consultation.studentName,
    studentMeta: consultation.studentMeta,
    dmText: consultation.dmText,
    circle: consultation.circle,
    baito: consultation.baito,
    freeTime: consultation.freeTime,
    memo: consultation.memo,
  };
}

interface ConsultationPanelProps {
  consultation: ConsultationDTO;
  onUpdated: (consultation: ConsultationDTO) => void;
  onDeleted: (id: string) => void;
  companyCount: number;
}

export function ConsultationPanel({
  consultation,
  onUpdated,
  onDeleted,
  companyCount,
}: ConsultationPanelProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(consultation));
  const [busy, setBusy] = useState<null | "save" | "generate" | "status" | "delete">(
    null,
  );
  const [error, setError] = useState("");
  const [syncedAt, setSyncedAt] = useState(consultation.updatedAt);

  // サーバー側で更新されたときだけ下書きを載せ替える。
  // 効果ではなく描画中に調整するのは、一度古い値を描いてから上書きする
  // 二重描画を避けるため(React の "Adjusting state when a prop changes")。
  // 相談の切り替えは親が key で作り直すので、ここでは更新時刻だけを見る。
  if (syncedAt !== consultation.updatedAt) {
    setSyncedAt(consultation.updatedAt);
    setDraft(toDraft(consultation));
    setError("");
  }

  const dirty = useMemo(() => {
    const saved = toDraft(consultation);
    return (Object.keys(saved) as (keyof Draft)[]).some(
      (key) => saved[key] !== draft[key],
    );
  }, [consultation, draft]);

  const set = (key: keyof Draft) => (value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const save = async (): Promise<ConsultationDTO | null> => {
    setBusy("save");
    setError("");
    try {
      const { consultation: updated } = await apiFetch<{
        consultation: ConsultationDTO;
      }>(`/api/consultations/${consultation.id}`, {
        method: "PATCH",
        body: JSON.stringify(draft),
      });
      onUpdated(updated);
      return updated;
    } catch (caught) {
      setError(toMessage(caught));
      return null;
    } finally {
      setBusy(null);
    }
  };

  const generate = async () => {
    setError("");
    // 未保存のまま生成すると、画面に見えている内容と AI に渡す内容がずれる。
    if (dirty && !(await save())) return;

    setBusy("generate");
    try {
      const { consultation: updated } = await apiFetch<{
        consultation: ConsultationDTO;
      }>(`/api/consultations/${consultation.id}/match`, { method: "POST" });
      onUpdated(updated);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(null);
    }
  };

  const changeStatus = async (status: ConsultationStatus) => {
    setBusy("status");
    setError("");
    try {
      const { consultation: updated } = await apiFetch<{
        consultation: ConsultationDTO;
      }>(`/api/consultations/${consultation.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      onUpdated(updated);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm(`「${consultation.studentName}」の相談を削除しますか?`)) {
      return;
    }
    setBusy("delete");
    setError("");
    try {
      await apiFetch(`/api/consultations/${consultation.id}`, { method: "DELETE" });
      onDeleted(consultation.id);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(null);
    }
  };

  const generating = busy === "generate";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-yellow font-display text-sm font-black"
        >
          {initial(consultation.studentName)}
        </span>
        <div className="mr-auto">
          <h2 className="font-display text-base font-black">
            {consultation.studentName}
          </h2>
          <p className="text-[11px] text-sub">
            {consultation.studentMeta || "メタ情報なし"}
          </p>
        </div>
        <StatusBadge status={consultation.status} />
        <button
          type="button"
          className="btn-ghost"
          onClick={remove}
          disabled={busy !== null}
        >
          削除
        </button>
      </header>

      {consultation.dmText ? (
        <blockquote className="max-w-prose rounded-[4px_16px_16px_16px] border border-line bg-panel px-3.5 py-2.5 text-[13.5px] leading-relaxed">
          {consultation.dmText}
        </blockquote>
      ) : null}

      <section className="card p-4">
        <h3 className="mb-3 text-xs font-bold text-sub">
          聞くのは3問だけ(それ以上は聞かない)
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Field
            label="① 部活・サークル"
            value={draft.circle}
            onChange={set("circle")}
            placeholder="例: テニサー 週2"
            disabled={busy !== null}
          />
          <Field
            label="② バイト"
            value={draft.baito}
            onChange={set("baito")}
            placeholder="例: 塾講師 週3"
            disabled={busy !== null}
          />
          <Field
            label="③ 使える時間"
            value={draft.freeTime}
            onChange={set("freeTime")}
            placeholder="例: 週8時間くらい"
            disabled={busy !== null}
          />
          <Field
            label="メモ(会話から拾えたこと)"
            value={draft.memo}
            onChange={set("memo")}
            placeholder="例: マーケが気になるらしい"
            disabled={busy !== null}
          />
        </div>

        <div className="mt-3">
          <Field
            label="届いたDM本文"
            value={draft.dmText}
            onChange={set("dmText")}
            placeholder="例: この前言ってたインターンってやつ、ちょっと気になってます"
            disabled={busy !== null}
            multiline
            rows={2}
          />
        </div>

        <button
          type="button"
          className="btn-primary mt-4"
          onClick={generate}
          disabled={busy !== null || companyCount === 0}
        >
          {generating ? "候補をしぼっています…" : "AIに1社しぼってもらう"}
        </button>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span aria-live="polite" className="mr-auto text-[11px] text-sub">
            {generating
              ? "生成中です。20秒ほどかかることがあります。"
              : dirty
                ? "未保存の変更があります(生成時に自動で保存します)"
                : "保存済み"}
          </span>
          <button
            type="button"
            className="btn"
            onClick={save}
            disabled={busy !== null || !dirty}
          >
            {busy === "save" ? "保存中…" : "保存"}
          </button>
        </div>

        {companyCount === 0 ? (
          <p className="mt-2 text-xs text-danger">
            候補企業プールが空です。先に企業を登録してください。
          </p>
        ) : null}

        <div className="mt-3">
          <ErrorBanner message={error} />
        </div>
      </section>

      <section className="card p-4">
        <h3 className="mb-2 text-xs font-bold text-sub">この相談の進み具合</h3>
        <div className="flex flex-wrap gap-2">
          {CONSULTATION_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => changeStatus(status)}
              disabled={busy !== null || consultation.status === status}
              aria-pressed={consultation.status === status}
              className={`chip border px-3 py-1.5 transition-colors ${
                consultation.status === status
                  ? "border-green bg-green-pale text-green-dark"
                  : "border-line bg-panel text-sub hover:bg-panel-muted"
              } disabled:cursor-default`}
            >
              {STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      </section>

      {consultation.latestMatch ? (
        <MatchResultView
          match={consultation.latestMatch}
          studentName={consultation.studentName}
        />
      ) : (
        <p className="px-1 text-xs leading-relaxed text-sub">
          まだ生成していません。3問を埋めて「AIに1社しぼってもらう」を押すと、
          候補1社と、そのまま送れる返信文が出ます。
        </p>
      )}
    </div>
  );
}
