/**
 * The shows the calendar CTA offers: this week's, best scored first.
 *
 * @module domains/anime/components/calendar-cta/picks
 */
import type { CalendarEpisode } from '@anime/types'
import { addDays, broadcastInstant } from '@anime/utils/calendar-time'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import type { WeekShow } from './types'

const SHOWS = 10

/**
 * @param episodes - Slots of the week, in Japan dates
 * @param monday - First day of the week
 * @returns One show per title with a known hour
 */
export const pickWeekShows = (
  episodes: readonly CalendarEpisode[],
  monday: string
): WeekShow[] => {
  const sunday = addDays(monday, 6)
  const seen = new Set<number>()
  return [...episodes]
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.malId - b.malId)
    .flatMap(({ malId, title, posterUrl, date, minutes }) => {
      if (minutes === null || date < monday || date > sunday) return []
      if (seen.has(malId)) return []
      seen.add(malId)
      const href = buildCatalogHref('anime', malId, title)
      const at = broadcastInstant(date, minutes)
      return [{ malId, title, posterUrl, href, at }]
    })
    .slice(0, SHOWS)
}
