/**
 * Cache of the calendar payloads.
 *
 * @module domains/anime/cache/calendar/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type {
  CalendarEpisode,
  CalendarSeasonAnime,
  CalendarSeasonCounts,
} from '@anime/types'

export const calendarWeekCache = defineCache<CalendarEpisode[]>({
  prefix: 'anime:calendar:week',
  version: 'animeCalendar',
  ttl: CacheTtl.Medium,
})

export const calendarSeasonCache = defineCache<CalendarSeasonAnime[]>({
  prefix: 'anime:calendar:season',
  version: 'animeCalendar',
  ttl: CacheTtl.Medium,
})

export const calendarCountsCache = defineCache<CalendarSeasonCounts>({
  prefix: 'anime:calendar:counts',
  version: 'animeCalendar',
  ttl: CacheTtl.Medium,
})
