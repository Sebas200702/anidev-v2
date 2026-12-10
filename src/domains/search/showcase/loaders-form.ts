/**
 * Data loaders for the search form showcase entries: bar, tabs, filters and
 * chips.
 *
 * @module domains/search/showcase/loaders-form
 * @remarks
 * The form components are views of a URL state; what is live is what the
 * `/search` route resolves around that state — the trending keyword, the
 * per-catalog counts of the `all` page, the filter vocabulary and the stored
 * facet names. Executed by the route, which falls back to the fixture.
 */
import {
  SEARCH_LANDING_LIST_LIMIT,
  SEARCH_UNFILTERED_FACETS,
} from '@search/constants'
import {
  countFilterOptions,
  searchFacetsService,
} from '@search/services/search-facets'
import { searchPageService } from '@search/services/search-page'
import { searchTrendingService } from '@search/services/search-trending'
import { buildSearchChips } from '@search/utils/search-links'
import { SHOWCASE_SEARCH_QUERY } from './constants'
import { showcaseCatalogState } from './loaders'

/** {@link SearchBar} prefilled with the top trending search. */
export const loadBar = async () => {
  const { value } = await searchTrendingService.list(SEARCH_LANDING_LIST_LIMIT)
  const [trending] = value
  if (!trending) return undefined
  return { formId: 'showcase-search', type: trending.type, q: trending.query }
}

/** {@link SearchTabs} of the live `all` page: every catalog's count. */
export const loadTabs = async () => {
  const q = SHOWCASE_SEARCH_QUERY
  const { groups } = await searchPageService.loadAll(q)
  if (groups.length === 0) return undefined
  const counts = Object.fromEntries(
    groups.map(({ type, total }) => [type, total])
  )
  const all = groups.reduce((sum, { total }) => sum + total, 0)
  return {
    state: { ...SEARCH_UNFILTERED_FACETS, type: 'all', q },
    counts: { all, ...counts },
  }
}

/** {@link SearchFilters} with the live anime vocabulary and option counts. */
export const loadFilters = async () => {
  const state = showcaseCatalogState
  const [facets, genres, demographics, counts] = await Promise.all([
    searchFacetsService.resolve(state),
    searchFacetsService.listGenres(),
    searchFacetsService.listDemographics(),
    countFilterOptions('anime'),
  ])
  if (!facets.ok || genres.length === 0) return undefined
  return {
    state,
    vocabulary: { genres, demographics, counts },
    labels: facets.filters,
    formId: 'showcase-search',
    activeCount: buildSearchChips(state, facets.filters).length,
  }
}

/** {@link SearchChips} with the stored names of the fixture's facets. */
export const loadChips = async () => {
  const state = showcaseCatalogState
  const facets = await searchFacetsService.resolve(state)
  if (!facets.ok) return undefined
  return { state, labels: facets.filters }
}
