/**
 * Data of the `/search` landing: trending and recent searches, catalog
 * sizes and artwork, popular genres and the top rated anime.
 *
 * @module domains/search/services/search-page/landing
 * @remarks
 * Every part is best effort — a failing one renders empty. Artwork is the
 * first result of the matching catalog search, read with that search's safety
 * floor. Only the catalog tiles ask for a total; everything else reads cards
 * alone ({@link listCards}).
 */
import type { AnimeCard } from '@anime/types'
import { singleFlight } from '@lib/cache/single-flight'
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
  enrichCatalogPage,
  fetchCatalogRequest,
} from '@search/services/catalog-search'
import { searchFacetsService } from '@search/services/search-facets'
import { searchHistoryService } from '@search/services/search-history'
import { searchTrendingService } from '@search/services/search-trending'
import { slugify } from '@search/utils/search-url'
import { pickArtwork } from './artwork'
import { listCards } from './list-cards'
import { loadTrendingArt } from './trending-art'
import type { CatalogCount, LandingView, RecentSearch } from './types'

const fetchPage = async (state: CatalogState, limit: number) => {
  const { value } = await fetchCatalogRequest(
    mapCatalogRequest(state, {}, limit)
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
    trending.map(async (search) => ({
      ...search,
      imageUrl: await loadTrendingArt(search).catch(() => undefined),
    }))
  )

const genreArt = async (name: string): Promise<string[]> => {
  const state: CatalogState = {
    ...SEARCH_UNFILTERED_FACETS,
    type: 'anime',
    genre: [slugify(name)],
  }
  // The name comes from the catalog, so there is no slug to resolve.
  const request = mapCatalogRequest(
    state,
    { genre: [name] },
    SEARCH_LANDING_LIST_LIMIT
  )
  return pickArtwork(await listCards(request).catch(() => []))
}

const loadGenres = async (): Promise<LandingView['genres']> => {
  const genres = await searchFacetsService.listPopularGenres(
    SEARCH_LANDING_LIST_LIMIT
  )
  const art = await Promise.all(genres.map(({ name }) => genreArt(name)))
  const used = new Set<string>()
  return genres.map((genre, index) => {
    const list = art[index] ?? []
    const imageUrl = list.find((url) => !used.has(url)) ?? list[0]
    if (imageUrl) used.add(imageUrl)
    return { ...genre, imageUrl }
  })
}

const loadTopAnime = async (): Promise<AnimeSearchCard[]> => {
  const list = (await listCards(
    mapCatalogRequest(
      { ...SEARCH_UNFILTERED_FACETS, type: 'anime', sort: 'score' },
      {},
      SEARCH_LANDING_TOP_LIMIT
    )
  )) as AnimeCard[]
  const page = await enrichCatalogPage({
    type: 'anime',
    list,
    total: list.length,
  })
  return page.list as AnimeSearchCard[]
}

const listRecents = async (userId?: string): Promise<RecentSearch[]> => {
  if (!userId) return []
  const rows = await searchHistoryService.list(
    userId,
    SEARCH_LANDING_LIST_LIMIT
  )
  return rows.flatMap(({ scope, query }) => (query ? [{ scope, query }] : []))
}

/** The parts that are the same for everybody. */
const loadShared = async (): Promise<Omit<LandingView, 'recents'>> => {
  const [trending, counts, genres, topAnime] = await Promise.all([
    searchTrendingService
      .list(SEARCH_LANDING_LIST_LIMIT)
      .then(({ value }) => addTrendingArtwork(value))
      .catch(() => []),
    countCatalogs(),
    loadGenres().catch(() => []),
    loadTopAnime().catch(() => []),
  ])
  return { trending, counts, genres, topAnime }
}

/**
 * Loads the landing for a visitor (recents only when signed in). Concurrent
 * requests share one load of the public parts, so a cold cache is filled once.
 */
export const loadLanding = async (userId?: string): Promise<LandingView> => {
  const [shared, recents] = await Promise.all([
    singleFlight('search:landing', loadShared),
    listRecents(userId).catch(() => []),
  ])
  return { ...shared, recents }
}
