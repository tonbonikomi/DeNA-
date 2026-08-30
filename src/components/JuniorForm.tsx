"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { apiFetch, toMessage } from "@/lib/client";

interface FormState {
  name: string;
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
  name: "",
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
 * 話を聞きたい側の登録。
 *
 * 属性を聞くのは絞り込みのためではなく、一覧を「自分に近い順」に並べるため。
 * だから必須は名前だけにして、埋めるほど並びが自分向きになる、という
 * 説明の書き方にしている。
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
      const { token } = await apiFetch<{ token: string }>("/api/juniors", {
        method: "POST",
        body: JSON.stringify(form),
      });
      router.push(`/u/${token}`);
    } catch (caught) {
      setError(toMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <section className="card p-4">
        <h2 className="section-label">① あなたのこと</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          必須は名前だけです。
          <strong className="text-ink">埋めるほど、一覧が自分に近い順に並びます。</strong>
        </p>
        <div className="flex flex-col gap-3">
          <Field
            label="名前(ニックネーム可・必須)"
            value={form.name}
            onChange={set("name")}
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
        <h2 className="section-label">② いま気になっていること(任意)</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          申し込みフォームの初期値になります。あとから何度でも書き換えられます。
        </p>
        <Field
          label="聞きたいこと"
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
        <h2 className="section-label">③ 共通の友達(任意)</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          名前を書いておくと、その友達とつながっている先輩が一覧の上に来ます。
          <strong className="text-ink">
            まったく知らない人より、友達の友達のほうが本音を話してくれます。
          </strong>
          ここに書いた名前が誰かに一覧で見えることはありません（実際に共通の友達だった
          場合にだけ、その人の名前がカードに出ます）。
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
        {submitting ? "登録しています…" : "登録して先輩を見る"}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-sub">
        アカウント登録はありません。あなた専用のマイページのURLが発行されます。
        <br />
        リンクは必ず保存してください。
      </p>
    </form>
  );
}
