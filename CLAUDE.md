# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

Gen（@gen_sobunya）のポートフォリオサイト兼、同人サークル「幻想サイクル」の公式WEBサイト。
**URL**: https://www.gensobunya.net  
**デプロイ**: Cloudflare Workers Static Assets（`cf` CLI、Workers Builds による GitHub 連携の GitOps）

技術スタック: Astro 7 + TypeScript + Tailwind CSS + MDX

## 開発コマンド

```bash
pnpm dev                 # cf dev 経由で astro dev を起動（localhost:4321）
pnpm build               # 本番ビルド（dist/）
pnpm test                # dist/ の検査（先に pnpm build を実行する）
pnpm lint                # ESLint
pnpm format:check        # Prettier の整形チェック（src scripts tests .github）
pnpm lint:text           # 日本語テキスト検証（textlint、jtf-style）
pnpm deploy:production   # dist/ を assets-only Worker として本番デプロイ（cf deploy ./dist）
pnpm deploy:preview      # dist/ をブランチ名のプレビューとしてデプロイ（cf previews deploy ./dist）
pnpm cx:sync [file]      # AJOCC リザルトからレース結果を取得し src/data/races.json を更新
```

`cx:sync` は手動で実行し、更新した `races.json` をコミットする。data.cyclocross.jp の robots.txt はクローラーを拒否しているため、ビルド時や定期実行で取得しない。引数に保存済み HTML のパスを渡すと、通信せずにそのファイルを解析する。`races.json` には日付・レース名・カテゴリ・順位・レース URL のみを保存し、氏名や JCF No. は保存しない。

`pnpm deploy` は pnpm 組み込みコマンドのため、デプロイには上記のスクリプト名を使う。

master 以外のブランチへの push は、Workers Builds が Worker Previews として `pnpm deploy:preview` でデプロイする。プレビュー URL は Cloudflare の GitHub App が PR にコメントする。

Workers の設定は `cloudflare.config.ts`（`cf/config` の `defineConfig`）で管理する。Wrangler の設定ファイルは使わない。リダイレクトは `public/_redirects` で定義し、Workers Static Assets がそのまま解釈する。

整形の適用は `pnpm prettier --write src/` で行う。

### テスト

`tests/dist.test.ts` は Node.js 標準の `node --test` で `dist/` を検査する。対象は、出力ページの一覧（draft の除外を含む）、RSS・サイトマップ・llms.txt、リダイレクト、記事の本文の有無、サイト内リンクと画像の参照先、同人誌の JSON-LD。軽量に保つため、テスト用の依存パッケージ、ブラウザ、外部への通信は使わない。

`src/pages/` に固定ページを追加した場合は、テスト内の期待するページ一覧にも追加する。

PR では `.github/workflows/test.yml` が build・test・lint・format:check・lint:text を実行する。いずれかが失敗するとジョブも失敗する。

### 日本語の表記

全角文字と半角文字の間にはスペースを入れない（`textlint --fix` で修正できる。見出し・太字・リンクの文字列は検査されない）。固有名詞などで特定の行だけ検査から外す場合は、`<!-- textlint-disable ルール名 -->` と `<!-- textlint-enable ルール名 -->` で囲む（前後に空行が必要。例: `2020_gogatsu/index.md`）。MDX では HTML コメントを使えない。

## アーキテクチャと構造

### ルーティング

- `/` → `src/pages/index.astro` — トップページ（概要・活動年表ヒートマップ・区分別一覧を1ページに統合）
- `/:slug/` → `src/pages/[slug].astro` — portfolio 詳細ページ（動的ルート）
- `/activities/` → `src/pages/activities.astro` — 全アクティビティ一覧（テーブル形式）
- `/rss.xml` → `src/pages/rss.xml.ts` — RSS フィード
- `/llms.txt` → `src/pages/llms.txt.ts` — AI エージェント向けのプロフィールと活動一覧（Markdown）

`trailingSlash: "always"` が設定されているため、URL末尾に `/` が必要。

### コンテンツ管理（Astro Content Collections）

コンテンツは `src/content/portfolio/` 以下にディレクトリ単位で管理。

```
src/content/portfolio/
  c106/
    index.mdx         # Frontmatter + 本文（MDXまたはMarkdown）
    cover.png         # カバー画像（相対パスで参照）
    sample1.jpg       # その他の画像
```

スキーマは `src/content.config.ts` で Zod により定義・検証される。

**重要な Frontmatter フィールド**:
| フィールド | 型 | 備考 |
|---|---|---|
| `title` | string | 必須 |
| `date` | Date | 必須 |
| `draft` | boolean | `true` = ビルドから除外 |
| `tags` | string[] | 表示用。`category` 未設定で `Doujin` を含むと同人の活動として集計 |
| `category` | `"doujin"` \| `"writing"` \| `"achievement"` \| `"product"` | 活動区分（同人誌・執筆・競技・開発）の振り分け |
| `outlet` | string | 執筆の掲載先 |
| `availability` | `"available"` \| `"soldout"` \| `"upcoming"` \| `"digital-only"` | 購入ボタン表示制御 |
| `purchase` | `PurchaseLink[]` | `{ label, url }` の配列。`availability: "soldout"` でボタン無効化 |

`category: "doujin"` の詳細ページでは JSON-LD（Schema.org Book型）が自動出力される。

### 静的データ

コンテンツ以外のサイトデータは `src/data/` で TypeScript ファイルとして管理:

- `activities.ts` — 活動区分の定義と、コンテンツ・プロダクトを統合した活動一覧（`getActivities()`）。トップページのヒートマップ、`/activities/`、`/llms.txt` が共通で使う
- `about.ts` — PROFILE（概要文・JSON-LD 用の情報）, SKILLS, INTERESTS
- `links.ts` — リンクグループ（型: `LinkGroup[]`）
- `races.json` — `pnpm cx:sync` が生成するレース結果（DNS を除く）。`getActivities()` が競技の活動として取り込み、年はシーズン（9月から翌年3月、開始年で表す）単位で集計し、全日本選手権の行は同シーズンの `category: "achievement"` 記事へリンクする
- `products.ts` — コンテンツページを持たないプロダクト。`since`（公開年）を設定すると年表に集計される
- `socials.ts` — SNS リンク

### コンポーネント構成

- `src/components/site/` — 全ページ共通のヘッダー・フッター（`Layout.astro` が読み込む）
- `src/components/home/` — トップページの各セクション（Intro, ActivityHeatmap, KindSection, ActivityList, RaceList, DoujinGrid など）
- `src/components/detail/` — 詳細ページ専用（PurchaseBar, RelatedWorks）
- `src/components/mdx/` — MDX 内で `import` して使用するコンポーネント（Gallery）
- `src/components/ui/` — 汎用UI（ThemeToggle）
- `src/components/units/mdx/` — MDX の画像差し替え（mdxpicture）

すべて Astro コンポーネントで、UI フレームワークは使わない。`ThemeToggle.astro` のスクリプトは、初回描画を遅らせないため `is:inline` で埋め込む。

### パスエイリアス

```typescript
import Foo from "@/components/Foo.astro"  // src/ を @ でエイリアス
```

### テーマとスタイリング

CSS Custom Properties は `src/styles/global.css` に定義。ダーク（デフォルト）/ ライト切り替えは `data-theme="light"` 属性で制御。

主要カスタムプロパティ: `--bg`, `--surface`, `--text-primary`, `--text-body`, `--text-muted`, `--border`, `--kind-doujin` / `--kind-writing` / `--kind-dev` / `--kind-race`（活動区分の色。`data-kind` 属性を付けた要素では `--kind` で参照できる）

区分色を変更する場合は、ヒートマップのセル（区分色を背景 22% / 42% / 100% で混色）と文字のコントラスト比を両テーマで 4.5:1 以上に保つこと。

フォント:
- 本文/見出し: 端末のフォント（Hiragino Sans、Noto Sans JP、Meiryo など）。日本語の Web フォントは使わない
- コード・英数字のラベル: JetBrains Mono（Google Fonts）

### MDX でのコンポーネント利用

```mdx
import Gallery from "@/components/mdx/Gallery.astro"

<Gallery>
  ![キャプション](./sample1.jpg)
  ![キャプション](./sample2.jpg)
</Gallery>
```

`Gallery` は CSS scroll-snap ベースのスライドショー。モバイルは横スワイプ、デスクトップはスクロール操作。

## アクセシビリティ（WCAG 2.1 AA 準拠）

このプロジェクトは **WCAG 2.1 AA** への準拠を目指して開発する。

- **コントラスト比**: テキストと背景のコントラスト比を AA 基準（通常テキスト 4.5:1、大きなテキスト 3:1）以上に保つ。テーマ変更時も両モードで確認する
- **フォーカス管理**: インタラクティブ要素（リンク、ボタン）には視認性の高いフォーカスインジケータを必ず設ける（`outline` を `none` に設定しない）
- **代替テキスト**: 情報を伝える画像には `alt` 属性を必ず設定する。装飾目的の画像は `alt=""` とする
- **セマンティクス**: ページ構造には適切な見出し階層（`h1` → `h2` → `h3`）と landmark 要素（`<main>`, `<nav>`, `<section aria-label>`）を使用する
- **キーボード操作**: マウスなしで全ての主要機能を操作できること。カスタムインタラクティブコンポーネントには ARIA ロールと `tabindex` を適切に付与する
- **モーション**: `prefers-reduced-motion` メディアクエリを尊重し、アニメーションを無効化できるようにする
- **フォームラベル**: フォーム要素（存在する場合）には関連付けられた `<label>` を設ける
