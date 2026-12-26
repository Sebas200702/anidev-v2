/**
 * Everything `/music` shows, loaded together.
 *
 * @module domains/music/services/music-landing-page/service
 */
import { musicLandingService } from '@music/services/music-landing'
import { musicListService } from '@music/services/music-list'
import { SEARCH_UNFILTERED_FACETS } from '@search/constants'
import { mapCatalogRequest } from '@search/mappers/catalog-request'
import { catalogSearchService } from '@search/services/catalog-search'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import type { ArtistSearchCard } from '@search/types'

const searchState = (facets: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'music',
  genre: [],
  status: [],
  format: [],
  sort: 'popularity',
  page: 1,
  ...facets,
})

const loadArtists = async (): Promise<ArtistSearchCard[]> => {
  const { value } = await catalogSearchService.searchRequest(
    mapCatalogRequest(
      { ...SEARCH_UNFILTERED_FACETS, type: 'artists', sort: 'popularity' },
      {},
      6
    )
  )
  return value.type === 'artists' ? value.list : []
}

/**
 * @param season - The season on air
 * @returns The props of every section of the landing
 * @throws {InfraError} On repository or cache failures
 */
export const loadMusicLanding = async (season: {
  name: string
  year: number
}) => {
  const [landing, all, artists] = await Promise.all([
    musicLandingService.getLanding(season.name.toLowerCase(), season.year),
    musicListService.getMusicList({ page: 1, limit: 1 }),
    loadArtists(),
  ])
  const searchHref = buildSearchPath(searchState({}))
  return {
    hero: {
      song: landing.openings[0] ?? null,
      total: all.value.total,
      searchHref,
    },
    versus: {
      openings: landing.openings,
      endings: landing.endings,
      viewAllHref: searchHref,
    },
    season: {
      songs: landing.season,
      label: `${season.name} ${season.year}`,
      viewAllHref: buildSearchPath(searchState({ year: season.year })),
    },
    artists: { artists, allHref: '/search/artists' },
    anime: landing.anime,
    years: landing.years.map((year) => ({
      ...year,
      href: buildSearchPath(searchState({ year: year.year })),
    })),
  }
}
