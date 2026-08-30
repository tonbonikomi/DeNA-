"use client";

import { useState } from "react";

import { CopyBlock } from "@/components/CopyBlock";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { apiFetch, toMessage } from "@/lib/client";
import type { CompanyDTO } from "@/lib/dto";

interface FormState {
  name: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  companyId: string;
  role: string;
  since: string;
  weeklyHours: string;
  selection: string;
  headline: string;
  canTell: string;
  wantBack: string;
  friends: string;
}

const EMPTY: FormState = {
  name: "",
  university: "",
  faculty: "",
  grade: "",
  circle: "",
  baito: "",
  companyId: "",
  role: "",
  since: "",
  weeklyHours: "",
  selection: "",
  headline: "",
  canTell: "",
  wantBack: "",
  friends: "",
};

/**
 * 先輩の登録。
 *
 * 聞いているのは、企業ページに載っていない項目だけ。選考が実際どうだったか、
 * 何を話せるか、かわりに何をお願いしたいか。会社の説明は企業マスタ側に
 * 持たせてあるので、先輩に書かせない。
 */
export function SenpaiSignupForm({ companies }: { companies: CompanyDTO[] }) {
  const [form, setForm] = useState<FormState>({
    ...EMPTY,
    companyId: companies[0]?.id ?? "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");

  const set = (key: keyof FormState) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const result = await apiFetch<{ token: string }>("/api/senpai", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setToken(result.token);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  if (token) {
    const url =
      typeof window === "undefined"
        ? `/senpai/${token}`
        : `${window.location.origin}/senpai/${token}`;
    return (
      <div className="flex flex-col gap-4">
        <div className="card p-4">
          <span className="chip bg-green text-white">登録しました</span>
          <h2 className="mt-3 font-display text-lg font-black">
            このリンクが、あなたの受付箱です
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-sub">
            後輩からの申し込みはすべてここに届きます。
            <strong className="text-ink">
              アカウントもパスワードもないので、このリンクを無くすと開けません。
            </strong>
            いますぐブックマークするか、自分宛てに送っておいてください。
          </p>
        </div>
        <CopyBlock label="あなたの受付箱のURL" text={url} />
        <a href={`/senpai/${token}`} className="btn-primary text-center">
          受付箱をひらく
        </a>
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <p className="card p-4 text-sm leading-relaxed text-sub">
        インターン先の候補がまだ登録されていません。運営に連絡してください。
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <section className="card p-4">
        <h2 className="section-label">① あなたのこと</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          後輩は「自分と近い人」を探しています。属性が埋まっているほど、
          あなたを本当に必要としている後輩に届きます。
        </p>
        <div className="flex flex-col gap-3">
          <Field
            label="名前(ニックネーム可・必須)"
            value={form.name}
            onChange={set("name")}
            maxLength={40}
            placeholder="三上"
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
              placeholder="4回生"
              disabled={submitting}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="サークル・部活"
              value={form.circle}
              onChange={set("circle")}
              maxLength={200}
              placeholder="テニスサークル"
              disabled={submitting}
            />
            <Field
              label="バイト"
              value={form.baito}
              onChange={set("baito")}
              maxLength={200}
              placeholder="塾講師"
              disabled={submitting}
            />
          </div>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="section-label">② いまのインターン</h2>
        <div className="mt-3 flex flex-col gap-3">
          <div>
            <label className="field-label" htmlFor="companyId">
              インターン先(必須)
            </label>
            <select
              id="companyId"
              className="field-input"
              value={form.companyId}
              disabled={submitting}
              onChange={(event) => set("companyId")(event.target.value)}
            >
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}({company.area})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="職種(必須)"
              value={form.role}
              onChange={set("role")}
              maxLength={200}
              placeholder="SNSマーケ"
              disabled={submitting}
            />
            <Field
              label="始めた時期"
              value={form.since}
              onChange={set("since")}
              maxLength={60}
              placeholder="2回の春から"
              disabled={submitting}
            />
            <Field
              label="いまの稼働"
              value={form.weeklyHours}
              onChange={set("weeklyHours")}
              maxLength={60}
              placeholder="週10h"
              disabled={submitting}
            />
          </div>
          <Field
            label="選考は実際どうだった?(ここが一番読まれます)"
            value={form.selection}
            onChange={set("selection")}
            multiline
            rows={2}
            maxLength={200}
            placeholder="面接1回だけ。志望動機より、週何時間動けるかを聞かれた"
            disabled={submitting}
          />
          <Field
            label="後輩へのひとこと"
            value={form.headline}
            onChange={set("headline")}
            maxLength={200}
            placeholder="意識高くないけど続いてます"
            disabled={submitting}
          />
        </div>
      </section>

      <section className="card p-4">
        <h2 className="section-label">③ お願い</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          「話せること」と「かわりにお願いしたいこと」を先に出しておくと、
          後輩は頼みやすくなり、あなたも一方的に消費されません。
        </p>
        <div className="flex flex-col gap-3">
          <Field
            label="話せること(必須)"
            value={form.canTell}
            onChange={set("canTell")}
            multiline
            rows={2}
            maxLength={200}
            placeholder="サークルとの両立の仕方、実際の1週間の使い方"
            disabled={submitting}
          />
          <Field
            label="かわりにお願いしたいこと(任意)"
            value={form.wantBack}
            onChange={set("wantBack")}
            maxLength={200}
            placeholder="よかったら同じ学部の友達にも紹介してほしい"
            disabled={submitting}
          />
        </div>
      </section>

      <section className="card p-4">
        <h2 className="section-label">④ 共通の友達(任意)</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          書いておくと、その友達とつながっている後輩にあなたが優先して出ます。
          名前が後輩に見えるのは、実際に共通の友達だった場合だけです。
        </p>
        <Field
          label="仲のいい友達の名前(カンマ区切り)"
          value={form.friends}
          onChange={set("friends")}
          multiline
          rows={2}
          maxLength={2000}
          placeholder="まなみ, 大河内"
          disabled={submitting}
        />
      </section>

      <ErrorBanner message={error} />

      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? "登録しています…" : "先輩として登録する"}
      </button>
    </form>
  );
}
