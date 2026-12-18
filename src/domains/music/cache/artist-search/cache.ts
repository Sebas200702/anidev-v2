/**
 * Artist search pages, key `music:artist-search:v<N>:{stableStringify(query)}`, fresh for
 * {@link CacheTtl.Medium}.
 *
 * @module domains/music/cache/artist-search/cache
 */
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import type { ArtistCard } from '@music/types'

/** One cached page of artist cards with the total of the filter set. */
export interface ArtistSearchPage {
  list: ArtistCard[]
  total: number
}

/** Cache of {@link ArtistSearchPage} per normalized filters plus `page`/`limit`. */
export const artistSearchCache = defineCache<ArtistSearchPage, [query: object]>(
  {
    key: (query) =>
      `${CacheKeyPrefix.MusicArtistSearch}:${stableStringify(query)}`,
    ttl: CacheTtl.Medium,
  }
)
