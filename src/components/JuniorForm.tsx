"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { apiFetch, toMessage } from "@/lib/client";

interface FormState {
  studentName: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  freeTime: string;
  wantToKnow: string;
  friends: string;
}

const EMPTY: FormState = {
  studentName: "",
  university: "",
  faculty: "",
  grade: "",
  circle: "",
  baito: "",
  freeTime: "",
  wantToKnow: "",
  friends: "",
};

/**
 * 後輩の入り口。
 *
 * 属性を聞くのは絞り込みのためではなく、「近い人だから信頼できる」を
 * 出すため。だから任意にしてあり、埋まっているほど候補の説明が具体的になる、
 * という説明の書き方にしている。必須は名前と聞きたいことの2つだけ。
 */
export function JuniorForm() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof FormState) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const { token } = await apiFetch<{ token: string }>("/api/consultations", {
        method: "POST",
        body: JSON.stringify(form),
      });
      router.push(`/r/${token}`);
    } catch (caught) {
      setError(toMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <section className="card p-4">
        <h2 className="section-label">① 聞きたいこと</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          ここだけは必ず書いてください。ふわっとしていて大丈夫です。
          先輩は「何を返せばいいか」が分かると返事しやすくなります。
        </p>
        <Field
          label="いま気になっていること"
          value={form.wantToKnow}
          onChange={set("wantToKnow")}
          multiline
          rows={3}
          maxLength={500}
          placeholder="例: そもそも長期インターンって何するの?サークルと両立できる?"
          disabled={submitting}
        />
      </section>

      <section className="card p-4">
        <h2 className="section-label">② あなたのこと</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          属性が近いほど「話が通じる先輩」を出せます。分かる範囲で大丈夫です。
        </p>
        <div className="flex flex-col gap-3">
          <Field
            label="名前(ニックネーム可・必須)"
            value={form.studentName}
            onChange={set("studentName")}
            maxLength={40}
            placeholder="まなみ"
            disabled={submitting}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="大学"
              value={form.university}
              onChange={set("university")}
              maxLength={60}
              placeholder="京都大学"
              disabled={submitting}
            />
            <Field
              label="学部"
              value={form.faculty}
              onChange={set("faculty")}
              maxLength={60}
              placeholder="経済学部"
              disabled={submitting}
            />
            <Field
              label="学年"
              value={form.grade}
              onChange={set("grade")}
              maxLength={60}
              placeholder="3回生"
              disabled={submitting}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="サークル・部活"
              value={form.circle}
              onChange={set("circle")}
              maxLength={200}
              placeholder="テニサー 週2"
              disabled={submitting}
            />
            <Field
              label="バイト"
              value={form.baito}
              onChange={set("baito")}
              maxLength={200}
              placeholder="塾講師 週3"
              disabled={submitting}
            />
            <Field
              label="週に使える時間"
              value={form.freeTime}
              onChange={set("freeTime")}
              maxLength={200}
              placeholder="週8時間くらい"
              disabled={submitting}
            />
          </div>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="section-label">③ 共通の友達(任意)</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          名前を書いておくと、その友達とつながっている先輩を優先して出します。
          <strong className="text-ink">
            まったく知らない人よりも、友達の友達のほうが本音を話してくれます。
          </strong>
          ここに書いた名前が先輩に見えることはありません(共通の友達がいた場合だけ、
          その人の名前が「共通の友達」として表示されます)。
        </p>
        <Field
          label="仲のいい友達の名前(カンマ区切り)"
          value={form.friends}
          onChange={set("friends")}
          multiline
          rows={2}
          maxLength={2000}
          placeholder="三上, 大河内, さくら"
          disabled={submitting}
        />
      </section>

      <ErrorBanner message={error} />

      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? "先輩をさがしています…" : "話を聞ける先輩をさがす"}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-sub">
        送信すると、あなた専用の結果ページのリンクが発行されます。
        <br />
        アカウント登録はありません。リンクは必ず保存してください。
      </p>
    </form>
  );
}
