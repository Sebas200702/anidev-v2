/**
 * Cache of the landing's most popular anime genres.
 *
 * @module domains/search/cache/search-facets/popular-genres
 * @remarks **Key:** `search:popular-genres:v<N>:{limit}` (no user input); a day, with a 30 d stale copy.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** A genre with how many anime carry it. */
export interface PopularGenre {
  name: string
  count: number
}

/** The `limit` genres with most titles. */
export const popularGenresCache = defineCache<PopularGenre[], [limit: number]>({
  key: (limit) =>
    `search:popular-genres:v${CACHE_VERSIONS.searchPopularGenres}:${limit}`,
  ttl: CacheTtl.Long,
})
