"use client";

import { useMemo, useState } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { SenpaiCard } from "@/components/SenpaiCard";
import { apiFetch, toMessage } from "@/lib/client";
import type { ApplicationDTO, JuniorDTO, SenpaiListItemDTO } from "@/lib/dto";
import { buildSenpaiList, industriesOf } from "@/lib/listing";
import { SORT_LABELS, SORT_KEYS, type SortKey } from "@/lib/rank";
import type { SenpaiQuery } from "@/lib/schemas";

interface SenpaiListProps {
  junior: JuniorDTO;
  items: SenpaiListItemDTO[];
}

const INITIAL_QUERY: SenpaiQuery = {
  q: "",
  industry: "",
  companyId: "",
  closeOnly: false,
  sort: "closeness",
};

/**
 * 先輩一覧。マイページの本体。
 *
 * 絞り込みはサーバーに投げ直さず、手元の配列に対してかける。
 * 数十〜数百人規模なら往復のほうが遅いし、チェックを外した瞬間に
 * 戻ってこないほうが「探している感じ」が途切れる。
 */
export function SenpaiList({ junior, items }: SenpaiListProps) {
  const [query, setQuery] = useState(INITIAL_QUERY);
  const [applications, setApplications] = useState(junior.applications);
  const [applyingTo, setApplyingTo] = useState<string | null>(null);
  const [error, setError] = useState("");

  const industries = useMemo(() => industriesOf(items), [items]);
  const companies = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items) seen.set(item.senpai.company.id, item.senpai.company.name);
    return [...seen].map(([id, name]) => ({ id, name }));
  }, [items]);

  const visible = useMemo(() => buildSenpaiList(items, query), [items, query]);

  const applicationsBySenpai = useMemo(
    () => new Map(applications.map((a) => [a.senpai.id, a])),
    [applications],
  );

  const set = <K extends keyof SenpaiQuery>(key: K, value: SenpaiQuery[K]) =>
    setQuery((current) => ({ ...current, [key]: value }));

  const apply = async (input: {
    senpaiId: string;
    wantToKnow: string;
    giveBack: string;
  }) => {
    setApplyingTo(input.senpaiId);
    setError("");
    try {
      const { application } = await apiFetch<{ application: ApplicationDTO }>(
        `/api/juniors/${junior.token}/applications`,
        { method: "POST", body: JSON.stringify(input) },
      );
      setApplications((current) => [application, ...current]);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setApplyingTo(null);
    }
  };

  const pending = applications.filter((a) => a.status === "PENDING").length;
  const accepted = applications.filter((a) => a.status === "ACCEPTED").length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <section className="card p-4">
        <h1 className="font-display text-lg font-black">
          {junior.name}さんのマイページ
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-sub">
          いま話を聞ける先輩 {items.length}人 ・ 申し込み済み {applications.length}件
          {pending > 0 && `（返事待ち ${pending}件）`}
          {accepted > 0 && `（日程が決まった ${accepted}件）`}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-sub">
          このページのURLがあなたの控えです。ブックマークしておいてください。
          先輩から返事が来ると、その先輩のカードに日程が出ます。
        </p>
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <input
          type="search"
          className="field-input"
          value={query.q}
          maxLength={200}
          placeholder="名前・会社・職種・話せることで検索"
          aria-label="先輩を検索"
          onChange={(event) => set("q", event.target.value)}
        />
        <div className="grid gap-2 sm:grid-cols-3">
          <select
            className="field-input"
            value={query.industry}
            aria-label="業界で絞り込む"
            onChange={(event) => set("industry", event.target.value)}
          >
            <option value="">すべての業界</option>
            {industries.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
          <select
            className="field-input"
            value={query.companyId}
            aria-label="インターン先で絞り込む"
            onChange={(event) => set("companyId", event.target.value)}
          >
            <option value="">すべてのインターン先</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
          <select
            className="field-input"
            value={query.sort}
            aria-label="並び順"
            onChange={(event) => set("sort", event.target.value as SortKey)}
          >
            {SORT_KEYS.map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-sub">
          <input
            type="checkbox"
            checked={query.closeOnly}
            onChange={(event) => set("closeOnly", event.target.checked)}
          />
          共通点かつながりがある先輩だけ表示する
        </label>
      </section>

      <ErrorBanner message={error} />

      <p className="text-xs text-sub">
        {visible.length}人 / {items.length}人
        {query.sort === "closeness" &&
          "（共通点と共通の友達が多い順。理由はカードのバッジに出ています）"}
      </p>

      <div className="flex flex-col gap-5">
        {visible.map((item) => (
          <SenpaiCard
            key={item.senpai.id}
            item={item}
            juniorName={junior.name}
            defaultWantToKnow={junior.wantToKnow}
            application={applicationsBySenpai.get(item.senpai.id)}
            onApply={apply}
            busy={applyingTo === item.senpai.id}
          />
        ))}
        {visible.length === 0 && (
          <p className="card px-4 py-8 text-center text-sm leading-relaxed text-sub">
            条件に合う先輩がいませんでした。
            <br />
            検索語を消すか、絞り込みを緩めてみてください。
          </p>
        )}
      </div>
    </div>
  );
}
