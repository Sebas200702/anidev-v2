/**
 * Music artist search and browse use case.
 *
 * @module domains/music/services/artist-search/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { stableStringify } from '@lib/cache/stable-stringify'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mapArtistCard } from '@music/mappers/artist-card'
import { normalizeProviders } from '@music/mappers/music-filters'
import { artistSearchRepository } from '@music/repositories/artist-search'
import type {
  ArtistCard,
  ArtistSearchFilters,
  ArtistSearchQuery,
} from '@music/types'

type ArtistPage = { list: ArtistCard[]; total: number }

/**
 * Normalizes the filters so equivalent requests share one cache key: blank
 * `query` and empty `provider` are dropped (browse / no store filter) and
 * providers are deduplicated in catalog order.
 */
const normalizeFilters = ({
  query,
  type,
  minSongs,
  provider,
  sort,
}: ArtistSearchFilters): ArtistSearchFilters => {
  const normalized: ArtistSearchFilters = {
    query: query?.trim() || undefined,
    type,
    minSongs,
    provider: normalizeProviders(provider),
    sort,
  }
  return Object.fromEntries(
    Object.entries(normalized).filter(([, value]) => value !== undefined)
  )
}

/** Coordinates the cached artist search. */
export const artistSearchService = {
  /**
   * Searches music artists by name (closest name first, then most songs), or
   * browses all of them by song count when `query` is absent.
   *
   * @param query - Validated {@link ArtistSearchQuery}
   * @returns `{ value: { list, total }, isStale }` — list and total share
   *   the same filters
   * @throws {InfraError} On database failure with no cached copy
   *
   * @remarks Cached for {@link CacheTtl.Medium} with a stale fallback under
   * `music:artist-search:v2:<stable normalized query>`.
   */
  search({
    page,
    limit,
    ...rawFilters
  }: ArtistSearchQuery): Promise<StaleResult<ArtistPage>> {
    const filters = normalizeFilters(rawFilters)
    const key = `${CacheKeyPrefix.MusicArtistSearch}:${stableStringify({ ...filters, page, limit })}`
    return withStaleCache({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<ArtistPage>(key),
      getStaleCache: (staleKey) => cacheGet<ArtistPage>(staleKey),
      setCache: (_, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Medium }),
      setStaleCache: (staleKey, value) =>
        cacheSet(staleKey, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () => {
        const [rows, total] = await Promise.all([
          artistSearchRepository.search({ ...filters, page, limit }),
          artistSearchRepository.count(filters),
        ])
        return { list: rows.map(mapArtistCard), total }
      },
    })
  },
}
