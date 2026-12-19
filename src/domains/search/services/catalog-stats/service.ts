/**
 * Catalog sizes for the About page hero.
 *
 * @module domains/search/services/catalog-stats/service
 * @remarks
 * **Key:** `search:catalog-stats:v1` (no user input).
 * **Staleness:** `CacheTtl.Long` (24 h; the catalog grows on ingest) with
 * a 30 d last-known-good copy served if the query fails. Counts are planner
 * estimates (see {@link catalogStatsRepository}) rounded down for display.
 */
import { catalogStatsCache } from '@search/cache/catalog-stats'
import {
  catalogStatsRepository,
  type CatalogCounts,
} from '@search/repositories/catalog-stats'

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
    const { value } = await catalogStatsCache.wrapStale(async () =>
      toDisplayCounts(await catalogStatsRepository.getCounts())
    )
    return value
  },
}
