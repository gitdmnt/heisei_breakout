# Heisei Breakout

Before/After画像の差分からブロック崩しを生成する React + Canvas アプリです。

## 開発

- 通常フロント開発: `bun run dev`
- ビルド: `bun run build`
- Lint: `bun run lint`

## Cloudflare Pages Functions のローカルテスト

1. 環境変数ファイルを作成
   - `.dev.vars.example` をコピーして `.dev.vars` を作成
2. アプリをビルド
   - `bun run build`
3. Pages Functions付きで起動
   - `bun run cf:dev`

または一括で:

- `bun run cf:build:dev`

起動後、`http://localhost:8788` で `functions/api/image.ts` が有効になります。

## セキュリティ設定

- `IMAGE_PROXY_ALLOW_HOSTS`:
  カンマ区切りの許可ホスト（推奨）
  例: `i.imgur.com,images.unsplash.com`
- `IMAGE_PROXY_MAX_BYTES`:
  1画像あたりの上限バイト数（既定 10MB）

`.dev.vars` は [ .gitignore ](.gitignore) で除外済みです。
