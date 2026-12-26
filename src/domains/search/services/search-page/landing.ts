/**
 * Data of the `/search` landing: trending and recent searches, catalog
 * sizes and artwork, popular genres and the top rated anime.
 *
 * @module domains/search/services/search-page/landing
 * @remarks
 * Every part is best effort — a failing one renders empty. Artwork is the
 * first result of the matching catalog search, so it shares that search's
 * cache and safety floor.
 */
import {
  CATALOG_SEARCH_TYPES,
  SEARCH_LANDING_LIST_LIMIT,
  SEARCH_LANDING_TOP_LIMIT,
  SEARCH_UNFILTERED_FACETS,
} from '@search/constants'
import {
  type CatalogState,
  mapCatalogRequest,
} from '@search/mappers/catalog-request'
import type { TrendingSearch } from '@search/schemas'
import {
  type AnimeSearchCard,
  catalogSearchService,
  fetchCatalogRequest,
} from '@search/services/catalog-search'
import { searchFacetsService } from '@search/services/search-facets'
import { searchHistoryService } from '@search/services/search-history'
import { searchTrendingService } from '@search/services/search-trending'
import { slugify } from '@search/utils/search-url'
import { pickArtwork } from './artwork'
import type { CatalogCount, LandingView, RecentSearch } from './types'

type Filters = Parameters<typeof mapCatalogRequest>[1]

const fetchPage = async (
  state: CatalogState,
  limit: number,
  filters: Filters = {}
) => {
  const { value } = await fetchCatalogRequest(
    mapCatalogRequest(state, filters, limit)
  )
  return value
}

/** Records and artwork per catalog: a short browse page. */
const countCatalogs = (): Promise<CatalogCount[]> =>
  Promise.all(
    CATALOG_SEARCH_TYPES.map(async (type) => {
      try {
        const page = await fetchPage(
          { ...SEARCH_UNFILTERED_FACETS, type },
          type === 'studios' ? 2 : 3
        )
        return { type, total: page.total, art: pickArtwork(page.list) }
      } catch {
        return { type, total: null, art: [] }
      }
    })
  )

const addTrendingArtwork = (trending: TrendingSearch[]) =>
  Promise.all(
    trending.map(async (search) => {
      const art = await fetchPage(
        { ...SEARCH_UNFILTERED_FACETS, type: search.type, q: search.query },
        1
      )
        .then((page) => pickArtwork(page.list))
        .catch(() => [])
      return { ...search, imageUrl: art[0] }
    })
  )

const loadGenres = async (): Promise<LandingView['genres']> => {
  const genres = await searchFacetsService.listPopularGenres(
    SEARCH_LANDING_LIST_LIMIT
  )
  const art = await Promise.all(
    genres.map(async ({ name }) => {
      try {
        const state: CatalogState = {
          ...SEARCH_UNFILTERED_FACETS,
          type: 'anime',
          genre: [slugify(name)],
        }
        const facets = await searchFacetsService.resolve(state)
        if (!facets.ok) return []
        const page = await fetchPage(
          state,
          SEARCH_LANDING_LIST_LIMIT,
          facets.filters
        )
        return pickArtwork(page.list)
      } catch {
        return []
      }
    })
  )
  const used = new Set<string>()
  return genres.map((genre, index) => {
    const list = art[index] ?? []
    const imageUrl = list.find((url) => !used.has(url)) ?? list[0]
    if (imageUrl) used.add(imageUrl)
    return { ...genre, imageUrl }
  })
}

const loadTopAnime = async (): Promise<AnimeSearchCard[]> => {
  const { value } = await catalogSearchService.searchRequest(
    mapCatalogRequest(
      { ...SEARCH_UNFILTERED_FACETS, type: 'anime', sort: 'score' },
      {},
      SEARCH_LANDING_TOP_LIMIT
    )
  )
  return value.list as AnimeSearchCard[]
}

const listRecents = async (userId?: string): Promise<RecentSearch[]> => {
  if (!userId) return []
  const rows = await searchHistoryService.list(
    userId,
    SEARCH_LANDING_LIST_LIMIT
  )
  return rows.flatMap(({ scope, query }) => (query ? [{ scope, query }] : []))
}

/** Loads the landing for a visitor (recents only when signed in). */
export const loadLanding = async (userId?: string): Promise<LandingView> => {
  const [trending, recents, counts, genres, topAnime] = await Promise.all([
    searchTrendingService
      .list(SEARCH_LANDING_LIST_LIMIT)
      .then(({ value }) => addTrendingArtwork(value))
      .catch(() => []),
    listRecents(userId).catch(() => []),
    countCatalogs(),
    loadGenres().catch(() => []),
    loadTopAnime().catch(() => []),
  ])
  return { trending, recents, counts, genres, topAnime }
}
