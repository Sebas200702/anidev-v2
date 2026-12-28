/**
 * The days of a list as the viewer's time zone sees them.
 *
 * @module domains/news/utils/news-dates/regroup
 */
import type { Locale } from '@shared/i18n/locales'
import { zonedParts } from '@anime/utils/calendar-time'
import { dayKanji, dayTitle, groupByDay } from './util'

const DAY_MS = 86_400_000
const NEAR = [
  { label: 'Today', spanish: 'Hoy', kanji: '今日' },
  { label: 'Yesterday', spanish: 'Ayer', kanji: '昨日' },
]

export interface ViewerDay {
  day: string
  label: string
  kanji: string
  /** Positions of the day's stories in the list given. */
  indexes: number[]
}

/** @returns The date of an instant in `timeZone` */
export const zonedDay = (iso: string | number, timeZone: string): string =>
  zonedParts(new Date(iso).getTime(), timeZone).date

/** @param publishedAts - newest first, as the page lists them */
export const regroupByZone = (
  publishedAts: readonly string[],
  timeZone: string,
  now: number,
  locale?: Locale
): ViewerDay[] => {
  const today = Date.parse(zonedDay(now, timeZone))
  const items = publishedAts.map((iso, index) => ({
    publishedAt: zonedDay(iso, timeZone),
    index,
  }))
  return groupByDay(items).map(({ day, items: inDay }) => {
    const near = NEAR[(today - Date.parse(day)) / DAY_MS]
    return {
      day,
      label:
        (locale === 'es-419' ? near?.spanish : near?.label) ??
        dayTitle(day, locale),
      kanji: near?.kanji ?? dayKanji(day),
      indexes: inDay.map((item) => item.index),
    }
  })
}
