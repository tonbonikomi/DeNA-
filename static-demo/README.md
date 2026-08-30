# 静的デモ用の app ディレクトリ

GitHub Pages はサーバーを動かせないので、公開用のビルドではここの `app/` を
`src/app/` の代わりに使います。差し替えは `.github/workflows/pages.yml` が
CI の中でだけ行い、リポジトリのファイルは書き換えません。

- `src/app/` … 本物（サーバーコンポーネント・API ルート・Prisma）
- `static-demo/app/` … デモ（クライアントだけ。保存先は localStorage）

画面のパーツ（`src/components/`）と、共通点・つながり・並び順のロジック
（`src/lib/`）は両方で同じものを使っています。UI の見た目を直すときは
`src/components/` を直せば、両方に反映されます。
