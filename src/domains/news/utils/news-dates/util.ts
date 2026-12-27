/**
 * Dates of the news pages. The server writes absolute UTC dates, because the
 * HTML is cached; the browser adds the relative ones (`news-time`).
 *
 * @module domains/news/utils/news-dates/util
 */
const WEEKDAY_KANJI = ['日', '月', '火', '水', '木', '金', '土']

const format = (options: Intl.DateTimeFormatOptions, iso: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(
    new Date(iso)
  )

export const dayTitle = (day: string): string =>
  format({ weekday: 'short', month: 'short', day: 'numeric' }, day)

export const dayKanji = (day: string): string =>
  `${WEEKDAY_KANJI[new Date(day).getUTCDay()]}曜`

export const weekdayName = (day: string): string =>
  format({ weekday: 'long' }, day)

export const monthShort = (iso: string): string =>
  format({ month: 'short' }, iso)

export const longDate = (iso: string): string =>
  format({ month: 'long', day: 'numeric', year: 'numeric' }, iso)

export interface NewsDay<T> {
  day: string
  items: T[]
}

/** Items must come newest first. */
export const groupByDay = <T extends { publishedAt: string }>(
  items: readonly T[]
): NewsDay<T>[] => {
  const groups: NewsDay<T>[] = []
  for (const item of items) {
    const day = item.publishedAt.slice(0, 10)
    const last = groups.at(-1)
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}

/** @returns Short and long "ago", or `null` when the date reads better */
export const agoParts = (iso: string, now: number): [string, string] | null => {
  const minutes = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days > 30) return null
  let [count, unit] = [minutes, 'minute']
  if (days) [count, unit] = [days, 'day']
  else if (hours) [count, unit] = [hours, 'hour']
  return [
    `${count}${unit.charAt(0)}`,
    `${count} ${unit}${count > 1 ? 's' : ''} ago`,
  ]
}

export const storyCount = (count: number): string =>
  `${count} ${count === 1 ? 'story' : 'stories'}`
