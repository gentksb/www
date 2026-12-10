import type { APIRoute } from "astro"
import { PROFILE } from "@/data/about"
import { LINKS_DATA } from "@/data/links"
import { SOCIALS } from "@/data/socials"
import { PRODUCTS } from "@/data/products"
import {
  KINDS,
  KIND_ORDER,
  getActivities,
  periodLabel
} from "@/data/activities"

export const GET: APIRoute = async ({ site }) => {
  const activities = await getActivities()
  const abs = (url: string) => new URL(url, site).href

  const sections = KIND_ORDER.map((kind) => {
    const items = activities
      .filter((a) => a.kind === kind)
      .map((a) => {
        const title = a.url ? `[${a.title}](${abs(a.url)})` : a.title
        const extra = [a.note, a.status].filter(Boolean).join(" / ")
        return `- ${periodLabel(a.kind, a.year)}: ${title}${extra ? `: ${extra}` : ""}`
      })
    if (kind === "dev") {
      items.unshift(
        ...PRODUCTS.filter((p) => p.since === undefined).map(
          (p) =>
            `- 公開中: ${p.url ? `[${p.name}](${p.url})` : p.name}: ${p.tagline}`
        )
      )
    }
    return [
      `## ${KINDS[kind].heading}`,
      "",
      KINDS[kind].description,
      "",
      ...items
    ].join("\n")
  })

  const links = [
    ...SOCIALS.map((s) => `- [${s.name}](${s.url})`),
    ...LINKS_DATA.flatMap((g) =>
      g.items.map((i) => `- [${i.title}](${i.url}): ${i.desc}`)
    )
  ]

  const body = [
    `# ${PROFILE.name}（${PROFILE.kana} / ${PROFILE.handle}）`,
    "",
    `> ${PROFILE.summary}`,
    "",
    `- [全活動の一覧](${abs("/activities/")})`,
    `- [RSS](${abs("/rss.xml")})`,
    "",
    ...sections.flatMap((s) => [s, ""]),
    "## Links",
    "",
    ...links,
    ""
  ].join("\n")

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  })
}
