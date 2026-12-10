import rss from "@astrojs/rss"
import { getCollection } from "astro:content"

export const GET = async () => {
  const entries = await getCollection("portfolio", ({ data }) => !data.draft)
  return rss({
    title: "Gen's Portfolio(幻想サイクル公式WEBサイト)",
    description:
      "ゲン(@gen_sobunya, gentksb, gensobunya)のポートフォリオサイト兼、同人サークル「幻想サイクル」の公式WEBサイト",
    site: import.meta.env.SITE,
    items: entries
      .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
      .map((entry) => ({
        title: entry.data.title,
        pubDate: entry.data.date,
        link: `/${entry.id}/`
      }))
  })
}
