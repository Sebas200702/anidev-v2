/**
 * Cache of the manga landing payload.
 *
 * @module domains/manga/cache/manga-landing/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { MangaLanding, ShelfManga } from '@manga/types'

export const mangaLandingCache = defineCache<MangaLanding>({
  prefix: 'manga:landing',
  version: 'mangaLanding',
  ttl: CacheTtl.Long,
})

/** The one work of the AniParty ticket, read without the rest of the landing. */
export const mangaTicketCache = defineCache<ShelfManga[]>({
  prefix: 'manga:landing:ticket',
  version: 'mangaTicket',
  ttl: CacheTtl.Long,
})
