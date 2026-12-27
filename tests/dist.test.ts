// `astro build` が出力した dist/ の検査。実行前に `pnpm build` が必要。外部への通信はしない。
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const ORIGIN = "https://www.gensobunya.net"
const DIST = new URL("../dist/", import.meta.url)
const CONTENT = new URL("../src/content/portfolio/", import.meta.url)

assert.ok(
  existsSync(DIST),
  "dist/ がありません。先に pnpm build を実行してください"
)

const read = (path: string) => readFileSync(new URL(path, DIST), "utf8")
const root = fileURLToPath(DIST)
const files = new Set(
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) =>
      relative(root, join(f.parentPath, f.name)).replaceAll("\\", "/")
    )
)
const htmlFiles = [...files].filter((f) => f.endsWith(".html"))

const entries = readdirSync(CONTENT).map((id) => {
  const file = ["index.md", "index.mdx"]
    .map((name) => new URL(`${id}/${name}`, CONTENT))
    .find((url) => existsSync(url))
  assert.ok(file, `${id} に index.md / index.mdx がありません`)
  const frontmatter = readFileSync(file, "utf8").split(/^---$/m)[1]
  return {
    id,
    // false と明記された記事だけを公開扱いにする
    published: /^draft:\s*false\b/m.test(frontmatter),
    doujin: /^category:\s*["']?doujin\b/m.test(frontmatter)
  }
})
const published = entries.filter((e) => e.published)
const entryUrls = published.map((e) => `${ORIGIN}/${e.id}/`).sort()

const matches = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].map((m) => m[1])

const redirects = new Set(matches(read("_redirects"), /^(\/\S*)/gm))

/** URL パスに対応する dist/ 内のファイル。trailingSlash: "always" のため末尾 / のないページは不可 */
const resolve = (pathname: string) => {
  const path = decodeURIComponent(pathname).slice(1)
  const candidates = /(^|\/)$/.test(path)
    ? [`${path}index.html`, `${path.slice(0, -1)}.html`]
    : [path]
  return candidates.find((f) => files.has(f))
}

/** サイト内 URL の問題点を返す。問題がない場合と外部 URL の場合は undefined */
const problemOf = (ref: string, base: string) => {
  const url = new URL(ref.replaceAll("&amp;", "&"), base)
  if (url.origin !== ORIGIN || redirects.has(url.pathname)) return
  const file = resolve(url.pathname)
  if (!file) return `${ref} の参照先がありません`
  const id = decodeURIComponent(url.hash.slice(1))
  if (id && file.endsWith(".html") && !read(file).includes(` id="${id}"`))
    return `${ref} の id がありません`
}

test("主要ページと、draft を除く全記事だけが出力されている", () => {
  const expected = [
    "404.html",
    "activities/index.html",
    "index.html",
    ...published.map((e) => `${e.id}/index.html`)
  ]
  assert.deepEqual(htmlFiles.sort(), expected.sort())
})

test("RSS・サイトマップ・llms.txt が公開中の記事と一致する", () => {
  const rss = matches(read("rss.xml"), /<item>.*?<link>(.*?)<\/link>/gs)
  assert.deepEqual(rss.sort(), entryUrls)

  assert.match(read("sitemap-index.xml"), /\/sitemap-0\.xml<\/loc>/)
  const sitemap = matches(read("sitemap-0.xml"), /<loc>(.*?)<\/loc>/g)
  assert.deepEqual(
    sitemap.sort(),
    [`${ORIGIN}/`, `${ORIGIN}/activities/`, ...entryUrls].sort()
  )

  const llms = read("llms.txt")
  assert.match(llms, /^# /)
  const refs = matches(llms, /\]\((.*?)\)/g)
  assert.deepEqual(
    entryUrls.filter((url) => !refs.includes(url)),
    []
  )
  const problems = refs.flatMap((ref) => problemOf(ref, ORIGIN) ?? [])
  assert.deepEqual(problems, [])
})

test("リダイレクトが既存のページを隠さず、転送先が存在する", () => {
  const rules = read("_redirects")
    .split("\n")
    .filter((line) => line.startsWith("/"))
  assert.ok(rules.length > 0)
  for (const rule of rules) {
    const [from, to] = rule.trim().split(/\s+/)
    // Workers Static Assets は静的ファイルより _redirects を優先する
    assert.equal(resolve(from), undefined, `${from} は既存のページと重複`)
    assert.equal(problemOf(to, ORIGIN), undefined, rule)
  }
})

test("記事の本文が空ではない", () => {
  for (const { id } of published) {
    const [, body] = read(`${id}/index.html`).split(/<div class="prose[^>]*>/)
    assert.match(body ?? "", /^\s*<(?!\/div>)/, id)
  }
})

test("サイト内リンクと画像の参照先が存在する", () => {
  const problems = new Set<string>()
  let count = 0
  for (const file of htmlFiles) {
    const base = `${ORIGIN}/${file.replace(/index\.html$/, "")}`
    for (const tag of read(file).match(/<[a-z][^>]*>/g) ?? []) {
      const refs = [
        ...matches(
          tag,
          /\s(?:href|src|poster|component-url|renderer-url)="([^"]*)"/g
        ),
        ...matches(tag, /\ssrcset="([^"]*)"/g).flatMap((set) =>
          set.split(/,\s+/).map((s) => s.trim().split(/\s+/)[0])
        ),
        // og:image など
        ...matches(tag, /^<meta\s.*\scontent="(https:\/\/[^"]*)"/g)
      ]
      for (const ref of refs) {
        count++
        const problem = problemOf(ref, base)
        if (problem) problems.add(`${file}: ${problem}`)
      }
    }
  }
  assert.ok(count > 0, "参照を1件も抽出できませんでした")
  assert.deepEqual([...problems], [])
})

test("同人誌の詳細ページの JSON-LD が読める", () => {
  const doujin = published.filter((e) => e.doujin)
  assert.ok(doujin.length > 0)
  for (const { id } of doujin) {
    const scripts = matches(
      read(`${id}/index.html`),
      /<script type="application\/ld\+json">(.*?)<\/script>/gs
    )
    assert.equal(scripts.length, 1, `${id} の JSON-LD の数`)
    const data = JSON.parse(scripts[0])
    assert.equal(data["@type"], "Book", id)
    assert.equal(data.url, `${ORIGIN}/${id}/`)
    assert.ok(data.name, id)
    if (data.image) assert.equal(problemOf(data.image, data.url), undefined, id)
  }
})
