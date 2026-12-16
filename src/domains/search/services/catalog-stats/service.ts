/**
 * Catalog sizes for the About page hero.
 *
 * @module domains/search/services/catalog-stats/service
 * @remarks
 * **Key:** `search:catalog-stats:v1` (no user input).
 * **Staleness:** {@link CacheTtl.Long} (24 h; the catalog grows on ingest) with
 * a 30 d last-known-good copy served if the query fails. Counts are planner
 * estimates (see {@link catalogStatsRepository}) rounded down for display.
 */
import { withStaleCache, cacheGet, cacheSet } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import {
  catalogStatsRepository,
  type CatalogCounts,
} from '@search/repositories/catalog-stats'

const KEY = `search:catalog-stats:v${CACHE_VERSIONS.catalogStats}`

/** Round-number precision of each catalog (an estimate is never exact). */
const ROUND_TO: Record<keyof CatalogCounts, number> = {
  anime: 100,
  manga: 100,
  music: 100,
  character: 1000,
}

/**
 * Rounds a count down to its step, so `29,412` reads as `29,400`.
 *
 * @example
 * roundCatalogCount(29_412, 100) // 29_400
 */
export const roundCatalogCount = (count: number, step: number): number =>
  count < step
    ? Math.max(0, Math.round(count))
    : Math.floor(count / step) * step

/** Display-ready counts of every catalog. */
export const toDisplayCounts = (counts: CatalogCounts): CatalogCounts => ({
  anime: roundCatalogCount(counts.anime, ROUND_TO.anime),
  manga: roundCatalogCount(counts.manga, ROUND_TO.manga),
  music: roundCatalogCount(counts.music, ROUND_TO.music),
  character: roundCatalogCount(counts.character, ROUND_TO.character),
})

export const catalogStatsService = {
  /**
   * Loads the rounded size of each catalog.
   *
   * @returns Counts per catalog
   * @throws {InfraError} When the database fails and no stale copy exists
   */
  async getCounts(): Promise<CatalogCounts> {
    const { value } = await withStaleCache<CatalogCounts>({
      key: KEY,
      staleKey: `${KEY}:stale`,
      getCache: () => cacheGet<CatalogCounts>(KEY),
      getStaleCache: (staleKey) => cacheGet<CatalogCounts>(staleKey),
      setCache: (_, counts) =>
        cacheSet(KEY, counts, { ttlSeconds: CacheTtl.Long }),
      setStaleCache: (staleKey, counts) =>
        cacheSet(staleKey, counts, { ttlSeconds: CacheTtl.Stale }),
      compute: async () =>
        toDisplayCounts(await catalogStatsRepository.getCounts()),
    })
    return value
  },
}
