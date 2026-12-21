/**
 * Backdrop picked for an entity page, key `anime:backdrop:{scope}`.
 *
 * @module domains/anime/cache/anime-backdrop/cache
 * @remarks
 * The scope is an entity (`character:422`) or a sorted candidate list. A pick with no
 * backdrop is cached too (`{}`), so an entity with no artwork is not queried on every request.
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'

/** A picked backdrop; `url` is absent when the entity has none. */
export interface CachedBackdrop {
  url?: string
}

/** Cache of {@link CachedBackdrop} per scope. */
export const animeBackdropCache = defineCache<CachedBackdrop>({
  prefix: CacheKeyPrefix.AnimeBackdrop,
  ttl: CacheTtl.Long,
})
