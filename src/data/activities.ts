import { getCollection, type CollectionEntry } from "astro:content"
import { PRODUCTS } from "@/data/products"
import RACES from "@/data/races.json"

export type ActivityKind = "doujin" | "writing" | "dev" | "race"

export const KIND_ORDER: ActivityKind[] = ["doujin", "writing", "dev", "race"]

export const KINDS: Record<
  ActivityKind,
  { label: string; heading: string; description: string }
> = {
  doujin: {
    label: "同人",
    heading: "同人誌",
    description:
      "サークル「幻想サイクル」として、コミックマーケットで自転車技術同人誌を頒布。Kindle 電子版とメロンブックス委託でも入手できます。"
  },
  writing: {
    label: "執筆",
    heading: "執筆",
    description:
      "東方Project二次創作の同人音楽シーンで、東方我楽多叢誌を中心にライブレポートやアルバムレビューを執筆。"
  },
  dev: {
    label: "開発",
    heading: "開発",
    description:
      "シクロクロスまわりの不便を解消する拡張機能や Web サービスを個人開発。技術記事は Zenn に投稿しています。"
  },
  race: {
    label: "競技",
    heading: "シクロクロス",
    description:
      "AJOCC のシクロクロスレースに参戦。シクロクロス全日本選手権の男子エリートにも出場しています。2017年以降のレース結果は AJOCC のリザルト（data.cyclocross.jp）から取り込んでいます。"
  }
}

export type Activity = {
  kind: ActivityKind
  year: number
  date?: Date
  title: string
  url?: string
  external: boolean
  note?: string
  status?: string
  championship?: boolean
}

export const RACE_SOURCE = RACES.source

const isChampionship = (name: string) => name.includes("全日本")

const formatRank = (rank: string) => rank.replace(/^(\d+)/, "$1位")

type PortfolioData = CollectionEntry<"portfolio">["data"]

export function kindOf(data: PortfolioData): ActivityKind | undefined {
  switch (data.category) {
    case "doujin":
      return "doujin"
    case "writing":
      return "writing"
    case "product":
      return "dev"
    case "achievement":
      return "race"
  }
  if (data.tags.includes("Doujin")) return "doujin"
  return undefined
}

export async function getActivities(): Promise<Activity[]> {
  const entries = await getCollection("portfolio", ({ data }) => !data.draft)

  const raceEntries = entries.filter((e) => kindOf(e.data) === "race")
  const linkedEntryIds = new Set<string>()

  const fromRaces = RACES.races.map((race): Activity => {
    const date = new Date(race.date)
    const championship = isChampionship(race.name)
    const entry = championship
      ? raceEntries.find(
          (e) => e.data.date.getFullYear() === date.getFullYear()
        )
      : undefined
    if (entry) linkedEntryIds.add(entry.id)
    return {
      kind: "race",
      year: date.getFullYear(),
      date,
      title: `${race.name} ${race.category}`.trim(),
      url: entry ? `/${entry.id}/` : race.url,
      external: !entry,
      note: formatRank(race.rank),
      championship
    }
  })

  const fromEntries = entries.flatMap((entry): Activity[] => {
    const kind = kindOf(entry.data)
    if (!kind || linkedEntryIds.has(entry.id)) return []
    return [
      {
        kind,
        year: entry.data.date.getFullYear(),
        date: entry.data.date,
        title: entry.data.title,
        url: `/${entry.id}/`,
        external: false,
        note: entry.data.outlet
      }
    ]
  })

  const fromProducts = PRODUCTS.flatMap((product): Activity[] =>
    product.since === undefined
      ? []
      : [
          {
            kind: "dev",
            year: product.since,
            title: product.name,
            url: product.url,
            external: true,
            note: product.tagline,
            status:
              product.status === "retired"
                ? `提供終了（${product.period ?? product.since}）`
                : "公開中"
          }
        ]
  )

  return [...fromEntries, ...fromRaces, ...fromProducts].sort(
    (a, b) =>
      b.year - a.year || (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)
  )
}

export function yearRange(
  activities: Activity[],
  until = new Date().getFullYear()
) {
  const min = Math.min(...activities.map((a) => a.year))
  const max = Math.max(until, ...activities.map((a) => a.year))
  return Array.from({ length: max - min + 1 }, (_, i) => min + i)
}

export function anchorId(kind: ActivityKind, year: number) {
  return `${kind}-${year}`
}

export function formatDate(date: Date) {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`
}
