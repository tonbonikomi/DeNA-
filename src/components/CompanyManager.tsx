"use client";

import { useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { apiFetch, toMessage } from "@/lib/client";
import type { CompanyDTO } from "@/lib/dto";

type NewCompany = Omit<CompanyDTO, "id" | "active">;

const EMPTY: NewCompany = {
  slug: "",
  name: "",
  industry: "",
  area: "",
  work: "",
  hours: "",
  wage: "",
  note: "",
};

export function CompanyManager({ initialCompanies }: { initialCompanies: CompanyDTO[] }) {
  const [companies, setCompanies] = useState(initialCompanies);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const set = (key: keyof NewCompany) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { company } = await apiFetch<{ company: CompanyDTO }>("/api/admin/companies", {
        method: "POST",
        body: JSON.stringify({ ...form, active: true }),
      });
      setCompanies((current) => [company, ...current]);
      setForm(EMPTY);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (company: CompanyDTO) => {
    setBusyId(company.id);
    setError("");
    try {
      const { company: updated } = await apiFetch<{ company: CompanyDTO }>(
        `/api/admin/companies/${company.id}`,
        { method: "PATCH", body: JSON.stringify({ active: !company.active }) },
      );
      setCompanies((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = companies.filter((company) => company.active).length;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="flex flex-col gap-3">
        <h2 className="section-label">
          インターン先マスタ(有効 {activeCount} / 全 {companies.length} 社)
        </h2>
        <p className="text-xs leading-relaxed text-sub">
          先輩が登録するときに選ぶ一覧です。「有効」な企業だけが選択肢に出ます。
          <strong className="text-ink">業界は後輩の一覧の絞り込みに使われます。</strong>
          先輩が紐づいている企業は削除できず、無効化になります
          (プロフィールから会社の情報が消えないようにするため)。
        </p>

        <ErrorBanner message={error} />

        <ul className="flex flex-col gap-2">
          {companies.map((company) => (
            <li
              key={company.id}
              className={`card flex flex-wrap items-center gap-3 p-3 ${
                company.active ? "" : "opacity-60"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold">
                  {company.name}
                  <span className="ml-1.5 font-normal text-xs text-sub">
                    — {company.work}
                  </span>
                </p>
                <p className="mt-0.5 font-mono text-[11.5px] text-sub">
                  {company.slug}
                  {company.industry ? ` ｜ ${company.industry}` : ""} ｜ {company.area} ｜{" "}
                  {company.hours} ｜ {company.wage}
                  {company.note ? ` ｜ ${company.note}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => toggleActive(company)}
                disabled={busyId === company.id}
              >
                {company.active ? "選択肢から外す" : "選択肢に戻す"}
              </button>
            </li>
          ))}
          {companies.length === 0 ? (
            <li className="rounded-xl border border-dashed border-line px-3 py-8 text-center text-xs text-sub">
              まだ1社もありません。右のフォームから追加してください。
            </li>
          ) : null}
        </ul>
      </section>

      <form onSubmit={add} className="card flex h-fit flex-col gap-2.5 p-4">
        <h2 className="text-[13px] font-bold">企業を追加</h2>
        <Field
          label="slug(内部ID・英小文字)"
          value={form.slug}
          onChange={set("slug")}
          placeholder="例: anchor"
          disabled={saving}
        />
        <Field
          label="会社名"
          value={form.name}
          onChange={set("name")}
          placeholder="例: Anchor."
          disabled={saving}
        />
        <Field
          label="業界(一覧の絞り込みに使われます)"
          value={form.industry}
          onChange={set("industry")}
          placeholder="例: IT・SaaS"
          disabled={saving}
        />
        <Field
          label="勤務地"
          value={form.area}
          onChange={set("area")}
          placeholder="例: 京都・リモート可"
          disabled={saving}
        />
        <Field
          label="仕事内容"
          value={form.work}
          onChange={set("work")}
          placeholder="例: SNSマーケ・学生向け企画"
          disabled={saving}
        />
        <Field
          label="稼働時間"
          value={form.hours}
          onChange={set("hours")}
          placeholder="例: 週8h〜"
          disabled={saving}
        />
        <Field
          label="時給"
          value={form.wage}
          onChange={set("wage")}
          placeholder="例: 時給1,200円"
          disabled={saving}
        />
        <Field
          label="補足(どんな人に合うか)"
          value={form.note}
          onChange={set("note")}
          placeholder="例: 未経験前提。京大生インターン多数"
          disabled={saving}
          multiline
          rows={2}
        />
        <button type="submit" className="btn-primary mt-1" disabled={saving}>
          {saving ? "追加中…" : "追加する"}
        </button>
      </form>
    </div>
  );
}
