export type Product = {
  name: string
  tagline: string
  url?: string
  stack: string[]
  status: "active" | "retired"
  since?: number
  period?: string
}

export const PRODUCTS: Product[] = [
  {
    name: "AJOCC Toys",
    tagline:
      "AJOCC のシクロクロスレース結果ページに機能を追加する Chrome 拡張機能",
    url: "https://chromewebstore.google.com/detail/ajocctoys/amaehgcenbhjoacemfgiljkfmjlglabi",
    stack: ["Chrome Extension", "JavaScript"],
    status: "active",
    since: 2025
  },
  {
    name: "AJOCCランクカードジェネレーター",
    tagline: "AJOCC のランクカード画像を生成する Web サービス",
    stack: [],
    status: "retired",
    since: 2019,
    period: "2019–2024"
  }
]
