/**
 * Poster of one trending search on the landing.
 *
 * @module domains/search/services/search-page/trending-art
 * @remarks
 * **Key:** `search:landing-art:v<N>:{type}:{query}`.
 * **Staleness:** `CacheTtl.Medium` (1 h), with a stale copy if the query
 * fails.
 */
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { SEARCH_UNFILTERED_FACETS } from '@search/constants'
import { mapCatalogRequest } from '@search/mappers/catalog-request'
import type { TrendingSearch } from '@search/schemas'
import { pickArtwork } from './artwork'
import { listCards } from './list-cards'

const landingArtCache = defineCache<
  string[],
  [type: TrendingSearch['type'], query: string]
>({
  key: (type, query) =>
    `search:landing-art:v${CACHE_VERSIONS.searchLandingArt}:${type}:${query}`,
  ttl: CacheTtl.Medium,
})

/** Image of the closest match of a trending search, if it has one. */
export const loadTrendingArt = async ({
  type,
  query,
}: TrendingSearch): Promise<string | undefined> => {
  const state = { ...SEARCH_UNFILTERED_FACETS, type, q: query }
  const { value } = await landingArtCache.wrapStale(type, query, async () =>
    pickArtwork(await listCards(mapCatalogRequest(state, {}, 1)))
  )
  return value[0]
}
