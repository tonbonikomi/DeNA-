"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { SenpaiCard } from "@/components/SenpaiCard";
import { ApplicationBadge } from "@/components/StatusBadge";
import { DEMO_JUNIOR_EXAMPLE, DEMO_SENPAIS } from "@/lib/demoData";
import {
  applyToSenpai,
  buildDemoList,
  commitState,
  decideApplication,
  getServerStateSnapshot,
  getStateSnapshot,
  resetState,
  subscribeToState,
  type DemoApplication,
  type DemoJunior,
  type DemoState,
} from "@/lib/demoStore";
import type { ApplicationDTO } from "@/lib/dto";
import { orPlaceholder } from "@/lib/format";
import { buildSenpaiList, industriesOf } from "@/lib/listing";
import { SORT_KEYS, SORT_LABELS, type SortKey } from "@/lib/rank";
import type { SenpaiQuery } from "@/lib/schemas";

type View = "junior" | "senpai";

const INITIAL_QUERY: SenpaiQuery = {
  q: "",
  industry: "",
  companyId: "",
  closeOnly: false,
  sort: "closeness",
};

const EMPTY_JUNIOR: DemoJunior = {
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
 * GitHub Pages 用のデモ。
 *
 * サーバーが無いので、後輩と先輩の両方を1つのブラウザの中で切り替えて触る。
 * 申し込みも承認も localStorage に入るだけで、他の人には届かない。
 * 一覧のカードと絞り込みはサーバー版とまったく同じコンポーネントを使っている。
 */
export function DemoApp() {
  // localStorage はビルド時のプリレンダーでは読めない。外部ストアとして
  // 購読しておくと、書き出した HTML と食い違わせずに、ハイドレーション直後へ
  // 保存済みの状態へ差し替えられる。
  const state = useSyncExternalStore(
    subscribeToState,
    getStateSnapshot,
    getServerStateSnapshot,
  );
  const [view, setView] = useState<View>("junior");
  const [error, setError] = useState("");

  const update = (next: DemoState) => commitState(next);

  const reset = () => {
    resetState();
    setError("");
    setView("junior");
  };

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <DemoNotice onReset={reset} hasData={state.junior !== null} />

      <div className="flex gap-2">
        <ViewTab active={view === "junior"} onClick={() => setView("junior")}>
          後輩として使う
        </ViewTab>
        <ViewTab active={view === "senpai"} onClick={() => setView("senpai")}>
          先輩として使う
          {state.applications.filter((a) => a.status === "PENDING").length > 0 && (
            <span className="ml-1.5 rounded-full bg-yellow px-1.5 text-[10px] text-ink">
              {state.applications.filter((a) => a.status === "PENDING").length}
            </span>
          )}
        </ViewTab>
      </div>

      <ErrorBanner message={error} />

      {view === "junior" ? (
        state.junior ? (
          <JuniorView state={state} onChange={update} onError={setError} />
        ) : (
          <RegisterView onDone={(junior) => update({ ...state, junior })} />
        )
      ) : (
        <SenpaiView state={state} onChange={update} onError={setError} />
      )}
    </main>
  );
}

function DemoNotice({
  onReset,
  hasData,
}: {
  onReset: () => void;
  hasData: boolean;
}) {
  return (
    <section className="card border-yellow/50 bg-yellow/10 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-base font-black">
          センパイマッチャー（デモ）
        </h1>
        {hasData && (
          <button type="button" className="btn" onClick={onReset}>
            デモをリセット
          </button>
        )}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-sub">
        これは動きを触って確かめるためのデモです。
        <strong className="text-ink">
          入力した内容はあなたのブラウザの中だけに保存され、他の人には届きません。
        </strong>
        本物は後輩と先輩が別々の端末から使い、申し込みが実際に相手へ届きます。
        上のタブで、後輩の画面と先輩の画面を切り替えられます。
      </p>
    </section>
  );
}

function ViewTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-bold transition-colors ${
        active
          ? "border-green bg-green text-white"
          : "border-line bg-panel text-sub hover:bg-green-pale"
      }`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* 後輩                                                                 */
/* ------------------------------------------------------------------ */

function RegisterView({ onDone }: { onDone: (junior: DemoJunior) => void }) {
  const [form, setForm] = useState(EMPTY_JUNIOR);

  const set = (key: keyof DemoJunior) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onDone(form);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <section className="card p-4">
        <h2 className="section-label">あなたのこと</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-sub">
          必須は名前だけです。
          <strong className="text-ink">埋めるほど、一覧が自分に近い順に並びます。</strong>
          共通の友達に「三上」か「さくら」と書くと、つながりの表示が見られます。
        </p>
        <div className="flex flex-col gap-3">
          <Field
            label="名前(必須)"
            value={form.name}
            onChange={set("name")}
            maxLength={40}
            placeholder={DEMO_JUNIOR_EXAMPLE.name}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="大学"
              value={form.university}
              onChange={set("university")}
              maxLength={60}
              placeholder={DEMO_JUNIOR_EXAMPLE.university}
            />
            <Field
              label="学部"
              value={form.faculty}
              onChange={set("faculty")}
              maxLength={60}
              placeholder={DEMO_JUNIOR_EXAMPLE.faculty}
            />
            <Field
              label="学年"
              value={form.grade}
              onChange={set("grade")}
              maxLength={60}
              placeholder={DEMO_JUNIOR_EXAMPLE.grade}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="サークル・部活"
              value={form.circle}
              onChange={set("circle")}
              maxLength={200}
              placeholder={DEMO_JUNIOR_EXAMPLE.circle}
            />
            <Field
              label="バイト"
              value={form.baito}
              onChange={set("baito")}
              maxLength={200}
              placeholder={DEMO_JUNIOR_EXAMPLE.baito}
            />
            <Field
              label="週に使える時間"
              value={form.freeTime}
              onChange={set("freeTime")}
              maxLength={200}
              placeholder={DEMO_JUNIOR_EXAMPLE.freeTime}
            />
          </div>
          <Field
            label="いま気になっていること"
            value={form.wantToKnow}
            onChange={set("wantToKnow")}
            multiline
            rows={2}
            maxLength={500}
            placeholder={DEMO_JUNIOR_EXAMPLE.wantToKnow}
          />
          <Field
            label="仲のいい友達の名前(カンマ区切り)"
            value={form.friends}
            onChange={set("friends")}
            maxLength={2000}
            placeholder={DEMO_JUNIOR_EXAMPLE.friends}
          />
        </div>
      </section>

      <button
        type="submit"
        className="btn-primary"
        disabled={form.name.trim().length === 0}
      >
        登録して先輩を見る
      </button>
      <button
        type="button"
        className="btn"
        onClick={() => onDone({ ...DEMO_JUNIOR_EXAMPLE })}
      >
        入力せずに、例のプロフィールで試す
      </button>
    </form>
  );
}

function JuniorView({
  state,
  onChange,
  onError,
}: {
  state: DemoState;
  onChange: (next: DemoState) => void;
  onError: (message: string) => void;
}) {
  const [query, setQuery] = useState(INITIAL_QUERY);

  const items = useMemo(() => buildDemoList(state), [state]);
  const industries = useMemo(() => industriesOf(items), [items]);
  const companies = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items) seen.set(item.senpai.company.id, item.senpai.company.name);
    return [...seen].map(([id, name]) => ({ id, name }));
  }, [items]);
  const visible = useMemo(() => buildSenpaiList(items, query), [items, query]);

  const applicationsBySenpai = useMemo(
    () => new Map(state.applications.map((a) => [a.senpaiId, a])),
    [state.applications],
  );

  const set = <K extends keyof SenpaiQuery>(key: K, value: SenpaiQuery[K]) =>
    setQuery((current) => ({ ...current, [key]: value }));

  const junior = state.junior;
  if (!junior) return null;

  const apply = async (input: {
    senpaiId: string;
    wantToKnow: string;
    giveBack: string;
  }) => {
    onError("");
    try {
      onChange(applyToSenpai(state, input));
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "申し込めませんでした。");
    }
  };

  return (
    <>
      <section className="card p-4">
        <h2 className="font-display text-base font-black">
          {junior.name}さんのマイページ
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-sub">
          いま話を聞ける先輩 {items.length}人 ・ 申し込み済み{" "}
          {state.applications.length}件
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-sub">
          申し込んだあと「先輩として使う」タブに切り替えると、
          相手側に何が届いているかを見て、承認まで試せます。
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
            application={toApplicationDTO(applicationsBySenpai.get(item.senpai.id), item)}
            onApply={apply}
            busy={false}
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
    </>
  );
}

/** カードはサーバー版と同じ型を受け取るので、デモ側の形から詰め替える。 */
function toApplicationDTO(
  application: DemoApplication | undefined,
  item: { senpai: ApplicationDTO["senpai"] },
): ApplicationDTO | undefined {
  if (!application) return undefined;
  return {
    id: application.id,
    senpai: item.senpai,
    from: null,
    wantToKnow: application.wantToKnow,
    giveBack: application.giveBack,
    status: application.status,
    slots: application.slots,
    chosenSlot: application.chosenSlot,
    senpaiReply: application.senpaiReply,
    createdAt: application.createdAt,
  };
}

/* ------------------------------------------------------------------ */
/* 先輩                                                                 */
/* ------------------------------------------------------------------ */

function SenpaiView({
  state,
  onChange,
  onError,
}: {
  state: DemoState;
  onChange: (next: DemoState) => void;
  onError: (message: string) => void;
}) {
  const applied = state.applications.map((a) => a.senpaiId);
  const [senpaiId, setSenpaiId] = useState(applied[0] ?? DEMO_SENPAIS[0]!.id);

  const senpai = DEMO_SENPAIS.find((s) => s.id === senpaiId) ?? DEMO_SENPAIS[0]!;
  const inbox = state.applications.filter((a) => a.senpaiId === senpai.id);

  const decide = (
    id: string,
    input: {
      status: "ACCEPTED" | "DECLINED" | "MET";
      chosenSlot?: string;
      senpaiReply?: string;
    },
  ) => {
    onError("");
    try {
      onChange(decideApplication(state, { id, ...input }));
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "返事を送れませんでした。");
    }
  };

  return (
    <>
      <section className="card p-4">
        <label className="field-label" htmlFor="who">
          どの先輩として見るか
        </label>
        <select
          id="who"
          className="field-input"
          value={senpai.id}
          onChange={(event) => setSenpaiId(event.target.value)}
        >
          {DEMO_SENPAIS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}（{option.company.name} / {option.role}）
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs leading-relaxed text-sub">
          本物では、先輩は自分の受付箱のURLを持っていて、自分宛ての申し込みだけが見えます。
          ここでは切り替えて、届いた側の画面を確かめられます。
        </p>
      </section>

      {inbox.length === 0 ? (
        <p className="card px-4 py-8 text-center text-sm leading-relaxed text-sub">
          {senpai.name}さん宛ての申し込みはまだありません。
          <br />
          「後輩として使う」タブから申し込むと、ここに届きます。
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {inbox.map((application) => (
            <InboxCard
              key={application.id}
              application={application}
              juniorName={state.junior?.name ?? "後輩"}
              onDecide={decide}
            />
          ))}
        </div>
      )}
    </>
  );
}

function InboxCard({
  application,
  juniorName,
  onDecide,
}: {
  application: DemoApplication;
  juniorName: string;
  onDecide: (
    id: string,
    input: {
      status: "ACCEPTED" | "DECLINED" | "MET";
      chosenSlot?: string;
      senpaiReply?: string;
    },
  ) => void;
}) {
  const [slot, setSlot] = useState(application.slots[0] ?? "");
  const [reply, setReply] = useState("");

  return (
    <article className="card overflow-hidden">
      <div className="card-header">
        <div className="flex items-center gap-2">
          <span className="font-display text-base font-black">{juniorName}さん</span>
          <ApplicationBadge status={application.status} />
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

        {application.status === "PENDING" ? (
          <>
            <div>
              <label className="field-label" htmlFor={`slot-${application.id}`}>
                会える日程を1つ選ぶ
              </label>
              <select
                id={`slot-${application.id}`}
                className="field-input"
                value={slot}
                onChange={(event) => setSlot(event.target.value)}
              >
                {application.slots.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <Field label="ひとこと(任意)" value={reply} onChange={setReply} maxLength={200} />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={!slot}
                onClick={() =>
                  onDecide(application.id, {
                    status: "ACCEPTED",
                    chosenSlot: slot,
                    senpaiReply: reply,
                  })
                }
              >
                この日程で受ける
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  onDecide(application.id, { status: "DECLINED", senpaiReply: reply })
                }
              >
                今回は見送る
              </button>
            </div>
          </>
        ) : (
          <div className="rounded-xl bg-panel-muted px-3 py-2 text-[13px] leading-relaxed">
            {application.status === "ACCEPTED" && (
              <>
                <strong>{application.chosenSlot}</strong> で確定しました。
                {application.senpaiReply && `「${application.senpaiReply}」`}
                <button
                  type="button"
                  className="btn-ghost ml-2"
                  onClick={() => onDecide(application.id, { status: "MET" })}
                >
                  面談済みにする
                </button>
              </>
            )}
            {application.status === "DECLINED" && (
              <span className="text-sub">
                見送りにしました。
                {application.senpaiReply && `「${application.senpaiReply}」`}
              </span>
            )}
            {application.status === "MET" && <>面談おつかれさまでした。</>}
          </div>
        )}

        <p className="text-[11px] text-sub">
          話せること: {orPlaceholder(
            DEMO_SENPAIS.find((s) => s.id === application.senpaiId)?.canTell,
            "(未記入)",
          )}
        </p>
      </div>
    </article>
  );
}
