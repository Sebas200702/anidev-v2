/**
 * Cache of the manga landing payload.
 *
 * @module domains/manga/cache/manga-landing/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { MangaLanding } from '@manga/types'

export const mangaLandingCache = defineCache<MangaLanding>({
  prefix: 'manga:landing',
  version: 'mangaLanding',
  ttl: CacheTtl.Long,
})
