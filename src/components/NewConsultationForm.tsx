"use client";

import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { apiFetch, toMessage } from "@/lib/client";
import type { ConsultationDTO } from "@/lib/dto";

const EMPTY = { studentName: "", studentMeta: "", dmText: "" };

/** 新しく届いた「ちょっと興味ある」を1件足す。最初は名前とDMだけでいい。 */
export function NewConsultationForm({
  onCreated,
}: {
  onCreated: (consultation: ConsultationDTO) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof typeof EMPTY) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { consultation } = await apiFetch<{ consultation: ConsultationDTO }>(
        "/api/consultations",
        { method: "POST", body: JSON.stringify(form) },
      );
      onCreated(consultation);
      setForm(EMPTY);
      setOpen(false);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="btn w-full" onClick={() => setOpen(true)}>
        ＋ 相談を追加
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-2.5 p-3">
      <Field
        label="名前"
        value={form.studentName}
        onChange={set("studentName")}
        placeholder="例: まなみ"
        disabled={saving}
        maxLength={40}
      />
      <Field
        label="学年・所属など"
        value={form.studentMeta}
        onChange={set("studentMeta")}
        placeholder="例: 経済3回・テニサー"
        disabled={saving}
      />
      <Field
        label="届いたDM"
        value={form.dmText}
        onChange={set("dmText")}
        placeholder="例: ちょっと興味あるかも笑"
        disabled={saving}
        multiline
        rows={2}
      />
      <ErrorBanner message={error} />
      <div className="flex gap-2">
        <button type="submit" className="btn flex-1" disabled={saving}>
          {saving ? "追加中…" : "追加"}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setOpen(false);
            setError("");
          }}
          disabled={saving}
        >
          やめる
        </button>
      </div>
    </form>
  );
}
