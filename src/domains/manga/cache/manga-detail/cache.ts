/**
 * Caches of the printed-media detail payloads, stale copy under `:stale`.
 *
 * @module domains/manga/cache/manga-detail/cache
 * @remarks `detail` is `v2` (slug and url changed), `full` is `v2` (relation urls carry the slug).
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { MangaDetails, MangaFullDetails } from '@manga/types'
import type { MangaRelatedSection } from './cache-types'

/** Cache of `/api/manga/:malId`, key `manga:detail:v<N>:<mangaId>`. */
export const mangaDetailCache = defineCache<MangaDetails>({
  prefix: 'manga:detail',
  version: 'mangaDetail',
  ttl: CacheTtl.Medium,
})

/** Cache of `/api/manga/:malId/full`, key `manga:full:v<N>:<mangaId>`. */
export const mangaFullCache = defineCache<MangaFullDetails>({
  prefix: 'manga:full',
  version: 'mangaFull',
  ttl: CacheTtl.Medium,
})

/** Cache of the related section of the page, key `manga:related:v<N>:<mangaId>`. */
export const mangaRelatedCache = defineCache<MangaRelatedSection>({
  prefix: 'manga:related',
  version: 'mangaRelated',
  ttl: CacheTtl.Medium,
})
