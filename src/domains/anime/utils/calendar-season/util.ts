/**
 * Filtering, ordering and paging of one season.
 *
 * @module domains/anime/utils/calendar-season/util
 * @remarks A season holds a few hundred titles, cached as one list.
 */
import { JST_OFFSET_MINUTES } from '@anime/utils/calendar-time'
import type { CalendarSeasonAnime } from '@anime/types'
import { SEASON_PAGE_SIZE } from './constants'
import type { SeasonFilters, SeasonSort } from './types'

/** Weekday in a zone `offset` minutes ahead of UTC. */
const localWeekday = (day: number, minutes: number | null, offset: number) => {
  if (minutes === null) return day
  const shifted = day * 1440 + minutes - JST_OFFSET_MINUTES + offset
  return Math.floor(((shifted + 10_080) % 10_080) / 1440)
}

const matches = (
  anime: CalendarSeasonAnime,
  { format, genre, weekday, offset }: SeasonFilters
) =>
  (format ? anime.type === format : anime.type !== 'Music') &&
  (!genre || anime.genres.includes(genre)) &&
  (weekday === null ||
    (anime.day !== null &&
      localWeekday(anime.day, anime.minutes, offset) === weekday))

type Compare = (a: CalendarSeasonAnime, b: CalendarSeasonAnime) => number

const byMembers: Compare = (a, b) =>
  (b.members ?? 0) - (a.members ?? 0) || a.malId - b.malId

const SORTS: Record<SeasonSort, Compare> = {
  popularity: byMembers,
  date: (a, b) =>
    (a.airedFrom ?? '9999').localeCompare(b.airedFrom ?? '9999') ||
    byMembers(a, b),
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1) || byMembers(a, b),
}

/**
 * @returns The most followed title as `lead`, the cards under it up to the
 * requested page (`shown`), that page alone (`pageItems`), how many titles are
 * on screen (`count`) and the filtered `total`
 */
export const selectSeason = (
  items: readonly CalendarSeasonAnime[],
  filters: SeasonFilters
) => {
  const found = items.filter((anime) => matches(anime, filters))
  const lead = [...found].sort(byMembers)[0] ?? null
  const rest = found.filter((anime) => anime !== lead).sort(SORTS[filters.sort])
  const end = filters.page * SEASON_PAGE_SIZE
  const shown = rest.slice(0, end)
  return {
    lead,
    shown,
    pageItems: rest.slice(end - SEASON_PAGE_SIZE, end),
    count: shown.length + (lead ? 1 : 0),
    total: found.length,
    hasMore: rest.length > end,
  }
}
