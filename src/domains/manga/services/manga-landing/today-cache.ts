/**
 * Cache of the chapters around today: an hour, unlike the day of the rest of
 * the landing.
 *
 * @module domains/manga/services/manga-landing/today-cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { TodayChapter } from '@manga/types'

export const todayChaptersCache = defineCache<TodayChapter[]>({
  prefix: 'manga:landing:chapters',
  version: 'mangaLanding',
  ttl: CacheTtl.Medium,
})
