# README

This is repository for gensobunya's portfolio website w/o blog.

[Go to website](https://www.gensobunya.net)

## Build & Deploy Pipeline

Cloudflare Workers Static Assets にデプロイします。`master` への push で Workers Builds が `pnpm build` と `pnpm deploy:production` を実行します。

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | `cf dev` 経由で `astro dev` を起動 |
| `pnpm build` | `astro build` で `dist/` を生成 |
| `pnpm deploy:production` | `cf deploy ./dist` で assets-only Worker として本番デプロイ |
| `pnpm deploy:preview` | `cf previews deploy ./dist` でブランチ名のプレビューをデプロイ |

Worker の設定は `cloudflare.config.ts` で管理します。手元からデプロイする場合は `pnpm exec cf auth login` で認証します。

---

## コンテンツ管理

### ディレクトリ構成

記事・作品データは `src/content/portfolio/` 以下にエントリごとのディレクトリで管理します。

```
src/content/portfolio/
  c106/
    index.mdx        ← 本文（MDX）
    c106-cover.png   ← カバー画像
    c106-sample1.jpg ← 本文で参照する画像
  c103/
    index.mdx
    ...
```

ファイル名は `index.md` または `index.mdx` を使います。
MDXは `import` や JSX コンポーネントを使いたい場合に選択します（例: `<Gallery>`）。

---

### Frontmatter リファレンス

各エントリの先頭に YAML フロントマターを記述します。

```yaml
---
title: "C106: ロードバイクお買い物論" # 必須: 記事タイトル
date: 2025-08-14 # 必須: 公開日 (YYYY-MM-DD)
draft: false # 必須: true にするとビルドから除外
tags: ["comicmarket", "C106", "Doujin"] # 必須: タグ配列
cover: "./c106-cover.png" # 任意: カバー画像（相対パス）

# ── カテゴリ ──────────────────────────────────────
category:
  "doujin" # 任意: "doujin" | "writing" | "achievement" | "product"
  # トップページの同人誌一覧への表示は category: "doujin" が必須

# ── 同人誌向けフィールド ───────────────────────────
price: 1000 # 任意: 頒布価格（円）
pages: 60 # 任意: ページ数
availability: "available" # 任意: "available" | "soldout" | "upcoming" | "digital-only"
purchase: # 任意: 購入リンク（PurchaseBar で表示）
  - label: "Kindle"
    url: "https://amzn.to/xxxxx"
  - label: "メロンブックス"
    url: "https://www.melonbooks.co.jp/..."

# ── ライター活動向けフィールド ─────────────────────
outlet: "東方我楽多叢誌" # 任意: 掲載媒体名（執筆の一覧と詳細ページに表示）
---
```

#### `availability` の挙動

詳細ページの購入欄は、`purchase` を設定した場合だけ表示されます。

| 値             | トップページの一覧 | 詳細ページの購入欄                             |
| -------------- | ------------------ | ---------------------------------------------- |
| `available`    | "頒布中"           | 購入ボタン                                     |
| `soldout`      | "頒布終了"         | 無効化した購入ボタンと "頒布終了"              |
| `upcoming`     | "準備中"           | 購入ボタンの代わりに "準備中"                  |
| `digital-only` | "電子版のみ"       | 購入ボタンと、電子版のみ販売していることの注記 |
| 未設定         | ラベルなし         | 購入ボタン                                     |

#### `tags` の凡例

| タグ          | 用途                                                                |
| ------------- | ------------------------------------------------------------------- |
| `Doujin`      | 同人誌エントリ                                                      |
| `comicmarket` | コミックマーケット頒布作品                                          |
| `Writing`     | ライター活動                                                        |

---

### 新規エントリの追加手順

#### 1. ディレクトリを作成する

```bash
mkdir src/content/portfolio/c107
```

#### 2. カバー画像を配置する

`src/content/portfolio/c107/` に画像ファイルをコピーします。
Astro の画像最適化が自動で適用されます。

#### 3. `index.mdx` を作成する

```mdx
---
title: "C107: タイトル"
date: 2026-08-01
draft: false
tags: ["comicmarket", "C107", "Doujin"]
cover: "./c107-cover.png"
category: "doujin"
price: 1000
pages: 60
availability: "available"
purchase:
  - label: "Kindle"
    url: "https://amzn.to/..."
---

import Gallery from "@/components/mdx/Gallery.astro"

本文をここに書きます。

<Gallery>

![表紙](./c107-cover.png)

![サンプル1](./c107-sample1.jpg)

</Gallery>
```

#### 4. ビルド確認

```bash
pnpm build
```

エラーがなければ `dist/` に静的ファイルが生成されます。

---

### `<Gallery>` コンポーネント

MDX 内でサンプルページなどをスライドショー表示するコンポーネントです。
CSS scroll-snap ベースで、依存パッケージなしで動作します。

```mdx
import Gallery from "@/components/mdx/Gallery.astro"

<Gallery>

![キャプション](./sample1.jpg)

![キャプション](./sample2.jpg)

</Gallery>
```

- 各画像をスロットの直接子要素として並べるだけで使えます
- モバイルでは横スワイプ、デスクトップではスクロールで操作します
- 2枚以上の場合、下部にページインジケーター（ドット）が表示されます

---

### テーマ・デザイン

カラーパレットは `src/styles/global.css` の CSS Custom Properties で管理しています。
`:root` がダーク、`[data-theme="light"]` がライトです。
ユーザーの `prefers-color-scheme` を初期値とし、右上のボタンで手動切り替えできます。
