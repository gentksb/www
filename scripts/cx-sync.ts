import { readFile, writeFile } from "node:fs/promises"

const SOURCE = "https://data.cyclocross.jp/racer/XTK-000-0013"
const OUTPUT = new URL("../src/data/races.json", import.meta.url)

type Race = {
  date: string
  name: string
  category: string
  rank: string
  url: string
}

const decode = (s: string) =>
  s
    .replace(/<br\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()

const cell = (row: string, name: string) =>
  row.match(new RegExp(`<td class="cell__${name}">([\\s\\S]*?)</td>`))?.[1]

function parse(html: string): Race[] {
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g) ?? []
  return rows.flatMap((row): Race[] => {
    const date = decode(cell(row, "date") ?? "")
    const race = cell(row, "race") ?? ""
    const rank = decode(cell(row, "rank") ?? "")
    const url = race.match(
      /href="(https:\/\/data\.cyclocross\.jp\/race\/\d+)"/
    )?.[1]
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(date) || !url) return []
    if (rank === "DNS") return []
    const label = decode(race)
    const split = label.lastIndexOf(" ")
    return [
      {
        date: date.replaceAll("/", "-"),
        name: split > 0 ? label.slice(0, split) : label,
        category: split > 0 ? label.slice(split + 1) : "",
        rank,
        url
      }
    ]
  })
}

async function load(path?: string) {
  if (path) return readFile(path, "utf8")
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`${SOURCE}: HTTP ${res.status}`)
  return res.text()
}

const races = parse(await load(process.argv[2]))
if (races.length === 0) throw new Error("レース結果の行が見つかりません")
races.sort((a, b) => b.date.localeCompare(a.date))
await writeFile(
  OUTPUT,
  `${JSON.stringify({ source: SOURCE, races }, null, 2)}\n`
)
console.log(`${races.length}件を ${OUTPUT.pathname} に書き出しました`)
