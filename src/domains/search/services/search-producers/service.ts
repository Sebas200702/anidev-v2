/**
 * Studios (anime companies) and magazines (manga magazines) searches.
 *
 * @module domains/search/services/search-producers/service
 */
import { CacheKeyPrefix } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { stableStringify } from '@lib/cache/stable-stringify'
import { withProducerCache } from '@producer/cache/producer-cache'
import { SEARCH_PRODUCERS_CACHE_SCOPE } from '@search/constants'
import { mapMagazineCard } from '@search/mappers/magazine-card'
import { mapStudioCard } from '@search/mappers/studio-card'
import {
  type MagazineSearchQuery,
  type ProducerSearchQuery,
  type StudioSearchQuery,
  searchProducersRepository as repository,
} from '@search/repositories/search-producers'
import type {
  MagazineSearchCard,
  StudioSearchCard,
} from '@search/services/catalog-search/types'
import { normalizeMagazineQuery, normalizeStudioQuery } from './helpers'

type Page<Card> = StaleResult<{ list: Card[]; total: number }>

const cacheKey = (kind: string, query: ProducerSearchQuery) =>
  `${CacheKeyPrefix.ProducerList}:${SEARCH_PRODUCERS_CACHE_SCOPE}:${kind}:${stableStringify(query)}`

/**
 * Searches the `producer` table without mixing its two merged MAL catalogs.
 *
 * @remarks
 * Both share the producer cache (a day, stale fallback): credits only change
 * with catalog ingestion. Requests are normalized first (`helpers.ts`), so
 * every filter varies the cache key and equivalent requests share one. A
 * blank query browses (most titles first).
 */
export const searchProducersService = {
  /**
   * Anime companies (studios, producers, licensors) by company title,
   * credit role, title count and founding decade.
   *
   * @throws {InfraError} On database failure with no cached copy
   */
  searchStudios(request: StudioSearchQuery): Promise<Page<StudioSearchCard>> {
    const query = normalizeStudioQuery(request)
    return withProducerCache(cacheKey('studios', query), async () => {
      const [rows, total] = await Promise.all([
        repository.getStudios(query),
        repository.countStudios(query),
      ])
      return { list: rows.map(mapStudioCard), total }
    })
  },

  /**
   * Manga magazines by magazine title, title count and publishing activity.
   *
   * @throws {InfraError} On database failure with no cached copy
   */
  searchMagazines(
    request: MagazineSearchQuery
  ): Promise<Page<MagazineSearchCard>> {
    const query = normalizeMagazineQuery(request)
    return withProducerCache(cacheKey('magazines', query), async () => {
      const [rows, total] = await Promise.all([
        repository.getMagazines(query),
        repository.countMagazines(query),
      ])
      return { list: rows.map(mapMagazineCard), total }
    })
  },
}
