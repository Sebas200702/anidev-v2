/**
 * Cache of the home category shelves.
 *
 * @module domains/search/cache/home-shelves/cache
 * @remarks
 * **Key:** `search:home-shelves:v<N>:{slot}`, a slot among
 * {@link HOME_SHELF_VARIANTS} draws; no user input, and the shelves already
 * carry the parental floor of their list services.
 * **Staleness:** {@link CacheTtl.Medium} (1 h, like the home's edge cache).
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { LoadedHomeShelf } from '@search/services/home-shelves'

/** Different shelf draws visitors rotate through. */
export const HOME_SHELF_VARIANTS = 12

/** One drawn set of shelves per slot. */
export const homeShelvesCache = defineCache<LoadedHomeShelf[], [slot: number]>({
  key: (slot) => `search:home-shelves:v${CACHE_VERSIONS.homeShelves}:${slot}`,
  ttl: CacheTtl.Medium,
})
