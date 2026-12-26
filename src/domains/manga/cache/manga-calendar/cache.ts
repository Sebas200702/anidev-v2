/**
 * Cache of the published chapters of a week.
 *
 * @module domains/manga/cache/manga-calendar/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { CalendarChapter } from '@manga/types'

export const mangaCalendarCache = defineCache<CalendarChapter[]>({
  prefix: 'manga:calendar',
  version: 'mangaCalendar',
  ttl: CacheTtl.Medium,
})
