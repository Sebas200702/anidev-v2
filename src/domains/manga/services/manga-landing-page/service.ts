/**
 * Everything `/manga` shows, loaded together.
 *
 * @module domains/manga/services/manga-landing-page/service
 */
import { mangaLandingService } from '@manga/services/manga-landing'
import { mangaListService } from '@manga/services/manga-list'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'

const searchState = (facets: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'manga',
  genre: [],
  status: [],
  format: [],
  sort: 'popularity',
  page: 1,
  ...facets,
})

/**
 * @returns The props of every section of the landing
 * @throws {InfraError} On repository or cache failures
 */
export const loadMangaLanding = async () => {
  const [landing, popular] = await Promise.all([
    mangaLandingService.getLanding(),
    mangaListService.getMangaList({ page: 1, limit: 11, sort: 'popularity' }),
  ])
  const featured = landing.top[0] ?? null
  return {
    hero: {
      total: popular.value.total,
      featured,
      author: landing.author,
      covers: popular.value.list
        .filter((work) => work.malId !== featured?.malId)
        .slice(0, 10),
      searchHref: buildSearchPath(searchState({})),
    },
    readable: {
      items: landing.readable,
      allHref: buildSearchPath(searchState({})),
    },
    demographics: landing.demographics.map((group) => ({
      ...group,
      href: buildSearchPath(searchState({ demo: [group.name] })),
    })),
    types: landing.types.map((group) => ({
      ...group,
      href: buildSearchPath(searchState({ format: [group.name] })),
    })),
    finished: {
      items: landing.finished,
      viewAllHref: buildSearchPath(
        searchState({ status: ['finished'], sort: 'score' })
      ),
    },
    top: {
      items: landing.top,
      viewAllHref: buildSearchPath(searchState({ sort: 'score' })),
    },
    pairs: landing.pairs,
    magazines: {
      items: landing.magazines,
      allHref: '/search/magazines',
    },
  }
}
