/**
 * データベースが未作成のときに出す画面。
 *
 * 素の Prisma エラーは「main.Company が存在しない」としか言わず、
 * 次に何をすればいいのか分からない。ここで手順そのものを見せる。
 */
export function SetupRequired() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="card p-6">
        <span className="chip bg-yellow/25 text-ink">セットアップが必要です</span>
        <h1 className="mt-3 font-display text-xl font-black">
          データベースがまだ作られていません
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-sub">
          初回は、テーブルの作成と初期データ(インターン先5社・先輩3人)の投入が必要です。
          dev サーバーを止めて、次のコマンドを実行してください。
        </p>

        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink px-4 py-3 font-mono text-[13px] text-bg">
          npm run setup
        </pre>

        <p className="mt-3 text-sm leading-relaxed text-sub">
          終わったら <code className="font-mono text-ink">npm run dev</code>{" "}
          で起動し直して、このページを再読み込みしてください。
        </p>

        <hr className="my-5 border-line" />

        <h2 className="text-[13px] font-bold">それでも直らないとき</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-xs leading-relaxed text-sub">
          <li>
            プロジェクト直下に <code className="font-mono">.env</code> があるか確認してください
            (<code className="font-mono">cp .env.example .env</code>)
          </li>
          <li>
            スキーマを書き換えた直後なら{" "}
            <code className="font-mono text-ink">npx prisma db push</code> だけでも直ります
          </li>
          <li>
            データを作り直したいときは{" "}
            <code className="font-mono text-ink">npm run db:reset</code>
          </li>
        </ul>
      </div>
    </div>
  );
}
