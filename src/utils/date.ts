/**
 * 日付はすべて日本時間で表示・集計する。
 * ビルド環境のタイムゾーンに左右されないよう、9時間進めて UTC として読む（日本に夏時間はない）。
 */
const toJst = (date: Date) => new Date(date.getTime() + 9 * 60 * 60 * 1000)

const pad = (n: number) => String(n).padStart(2, "0")

export const yearOf = (date: Date) => toJst(date).getUTCFullYear()
export const monthOf = (date: Date) => toJst(date).getUTCMonth() + 1
export const dayOf = (date: Date) => toJst(date).getUTCDate()

/** 2026-01-02 */
export const isoDate = (date: Date) => toJst(date).toISOString().slice(0, 10)
/** 2026/1/2 */
export const slashDate = (date: Date) =>
  `${yearOf(date)}/${monthOf(date)}/${dayOf(date)}`
/** 01/02 */
export const monthDay = (date: Date) =>
  `${pad(monthOf(date))}/${pad(dayOf(date))}`
/** 2026.01 */
export const yearMonth = (date: Date) => `${yearOf(date)}.${pad(monthOf(date))}`
