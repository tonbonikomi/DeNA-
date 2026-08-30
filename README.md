# ひとことインターン — 相談役コンソール

後輩から届いた「ちょっと興味あるかも」という一言に、**候補1社ぶんの返信文**で返すための、相談役だけが見る裏側の画面です。

学生側がすることは「ちょっと興味ある」と送ることだけ。相談役は3問だけ聞いて、AI に1社しぼってもらい、そのまま送れる DM をコピーして返します。

> 京大マーケティング研究所 2days プロトタイプ(D班)の 1 ファイル版 `hitokotoconsole.jsx` を、実際に運用できる形に作り直したものです。

---

## できること

| 画面 | やること |
|---|---|
| `/` 相談コンソール | 届いた相談の一覧・追加・削除、3問フォームの記入、AI 実行、生成された DM のコピー、ステータス管理 |
| `/companies` 企業プール | AI に渡す候補企業の追加と、紹介の停止・再開 |

相談は `未対応 → 候補あり → 送信済み → 面談待ち → 完了` の順に進みます。

---

## セットアップ

必要なもの: Node.js 20 以上と、[Anthropic の API キー](https://console.anthropic.com/settings/keys)。

```bash
npm install                 # postinstall で prisma generate まで走ります
cp .env.example .env        # ANTHROPIC_API_KEY を書き込んでください
npm run setup               # DB を作成して初期データを入れる
npm run dev                 # http://localhost:3000
```

`npm run setup` は `prisma generate` → `prisma db push` → シード投入をまとめて実行します。データを作り直したいときは `npm run db:reset`。

### 環境変数

| 変数 | 必須 | 説明 |
|---|---|---|
| `ANTHROPIC_API_KEY` | ○ | サーバー側だけで読みます。`NEXT_PUBLIC_` を付けないでください |
| `ANTHROPIC_MODEL` | | 既定は `claude-opus-5` |
| `DATABASE_URL` | | 既定は `file:./prisma/dev.db` |
| `CONSOLE_PASSWORD` | | 設定すると全ページ・全 API が HTTP Basic 認証で保護されます。**公開環境では必ず設定してください** |

---

## 元のプロトタイプから変えたところ

| | 元の `hitokotoconsole.jsx` | いま |
|---|---|---|
| AI 呼び出し | ブラウザから `api.anthropic.com` を直接 fetch。API キーが無く、あっても CORS とキー露出で動かない | サーバーの `POST /api/consultations/[id]/match` 経由。キーはサーバーにしか無い |
| 出力の形式 | 「JSONだけ返して」と指示し、``` を文字列置換で剥がして `JSON.parse` | Structured Outputs(Zod スキーマ)で型が保証された `parsed_output` を受け取る |
| 企業が見つからないとき | `|| COMPANIES[0]` で黙って別の会社にすり替わる | 502 で失敗させる。「候補は1社だけ」が商品の核なので、間違った紹介を通さない |
| データ | 定数配列とメモリ上の state。リロードで消える | SQLite に永続化。生成結果は履歴として追記 |
| エラー | 全部まとめて「生成に失敗しました」 | 原因ごとに status と日本語メッセージ(キー未設定 / 混雑 / タイムアウト / 拒否 / 未知の企業…) |
| 入力 | 検証なし。名前が空だと `form.name[0]` でクラッシュ | Zod でクライアント・サーバー両方を検証。サロゲートペアも壊さない |
| 企業プール | ソース内の定数 | 画面から追加・停止できる。紹介実績のある企業は削除ではなく無効化 |
| 認証 | なし | `CONSOLE_PASSWORD` による Basic 認証 |
| スタイル | 全部インラインスタイル | Tailwind v4 のトークンとコンポーネントクラス |
| テスト | なし | 48 件(Vitest + Testing Library) |

---

## 構成

```
src/
├── app/
│   ├── page.tsx                              相談コンソール
│   ├── companies/page.tsx                    企業プール
│   └── api/
│       ├── companies/…                       企業の CRUD
│       └── consultations/…
│           └── [id]/match/route.ts           ← AI 実行はここだけ
├── components/                               クライアント側の UI
├── lib/
│   ├── matching.ts    Anthropic 呼び出し・出力の正規化・エラー変換
│   ├── prompt.ts      プロンプト組み立て(純粋関数)
│   ├── slots.ts       面談候補枠の生成(純粋関数)
│   ├── schemas.ts     Zod スキーマ(クライアント/サーバー共用)
│   ├── dto.ts         Prisma の行 → ブラウザに渡す形
│   └── db.ts          Prisma クライアント
├── proxy.ts                                  Basic 認証
└── generated/prisma/                         Prisma の生成物(コミットしない)
```

### AI 呼び出しの設計

`src/lib/matching.ts` の一箇所に閉じています。

- **モデル**: `claude-opus-5`、`effort: "medium"`(短い生成なので深く考えさせすぎない)
- **Structured Outputs**: Zod スキーマをそのまま出力形式に渡し、`parsed_output` で受け取る。文字列の後処理や `JSON.parse` は不要
- **プロンプトキャッシュ**: 相談ごとに変わらない指示は `system` に置き `cache_control` を付ける。企業プールは slug 順に固定して、プロンプトの前半が毎回同じになるようにしている
- **拒否時のフォールバック**: `fallbacks: "default"` を有効化。安全性分類器が拒否した場合に Anthropic 側で別モデルに回す。それでも拒否されたら 422 として画面に出す
- **失敗時**: 相談のステータスは変更しない。「候補あり」なのに中身が無い、という食い違いを作らない

---

## 開発コマンド

```bash
npm run dev         開発サーバー
npm run build       本番ビルド(prisma generate 込み)
npm run start       本番サーバー
npm test            テスト
npm run typecheck   型チェック
npm run lint        ESLint
npm run db:reset    DB を作り直してシードし直す
```

---

## 本番に出すときの注意

- `CONSOLE_PASSWORD` を必ず設定してください。学生の DM 本文が入る画面です
- SQLite はファイル1つで動く代わりに、コンテナを作り直すと消えます。継続運用するなら PostgreSQL へ:
  1. `prisma/schema.prisma` の `provider` を `postgresql` に変更
  2. `src/lib/db.ts` と `prisma/seed.ts` のアダプタを `@prisma/adapter-pg` に差し替え
  3. `DATABASE_URL` を接続文字列に変更
- 生成には 20 秒ほどかかることがあります。ホスティング側の関数タイムアウトを確認してください(ルート側では `maxDuration = 120` を宣言しています)
