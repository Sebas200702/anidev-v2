/**
 * Music artist search and browse use case.
 *
 * @module domains/music/services/artist-search/service
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import { artistSearchCache } from '@music/cache/artist-search'
import type { ArtistSearchPage } from '@music/cache/artist-search'
import { mapArtistCard } from '@music/mappers/artist-card'
import { normalizeProviders } from '@music/mappers/music-filters'
import { artistSearchRepository } from '@music/repositories/artist-search'
import type { ArtistSearchFilters, ArtistSearchQuery } from '@music/types'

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
   * @remarks Cached for `CacheTtl.Medium` with a stale fallback under
   * `music:artist-search:v2:<stable normalized query>`.
   */
  search({
    page,
    limit,
    ...rawFilters
  }: ArtistSearchQuery): Promise<StaleResult<ArtistSearchPage>> {
    const filters = normalizeFilters(rawFilters)
    return artistSearchCache.wrapStale(
      { ...filters, page, limit },
      async () => {
        const [rows, total] = await Promise.all([
          artistSearchRepository.search({ ...filters, page, limit }),
          artistSearchRepository.count(filters),
        ])
        return { list: rows.map(mapArtistCard), total }
      }
    )
  },
}
