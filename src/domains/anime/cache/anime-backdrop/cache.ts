/**
 * Cache of the backdrop picked for an entity page.
 *
 * @module domains/anime/cache/anime-backdrop/cache
 * @remarks
 * **Key:** `anime:backdrop:{scope}` — the scope is an entity (`character:422`)
 * or a sorted candidate list. A pick with no backdrop is cached too (`{}`),
 * so an entity with no artwork is not queried on every request.
 *
 * **TTL:** `CacheTtl.Long` (86400 s).
 *
 * @see {@link animeBackdropService}
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'

/** Cached outcome of a pick; `url` is absent when nothing qualified. */
export interface CachedBackdrop {
  url?: string
}

/** Read-through cache of backdrop picks. */
export const animeBackdropCache = {
  /** Builds the key of one scope. */
  key(scope: string) {
    return `${CacheKeyPrefix.AnimeBackdrop}:${scope}`
  },

  /** Retrieves the cached pick, or `null` on miss. */
  async get(scope: string): Promise<CachedBackdrop | null> {
    return await cacheGet<CachedBackdrop>(this.key(scope))
  },

  /** Stores the pick with the long TTL. */
  async set(scope: string, value: CachedBackdrop) {
    await cacheSet<CachedBackdrop>(this.key(scope), value, {
      ttlSeconds: CacheTtl.Long,
    })
  },
}
