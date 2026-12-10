/**
 * Data loaders for the search results-area showcase entries.
 *
 * @module domains/search/showcase/loaders
 * @remarks
 * Declared here and **executed by the route**, inside a `try/catch` that falls
 * back to the entry's fixture. Every loader asks {@link searchPageService} for
 * the page the fixture state describes — the same call the `/search` route
 * makes — and builds the props the route would pass. Returning `undefined`
 * ("no usable record", e.g. zero hits) makes the panel report a fixture render.
 */
import { splitResults } from '@search/components/search-results'
import { SEARCH_PAGE_SIZE, SEARCH_TYPE_LABELS } from '@search/constants'
import { searchStateFixture } from '@search/fixtures'
import type { CatalogState } from '@search/mappers/catalog-request'
import {
  type CatalogPageView,
  searchPageService,
} from '@search/services/search-page'
import { searchFacetsService } from '@search/services/search-facets'
import { buildSearchChips } from '@search/utils/search-links'
import {
  buildSearchMetadata,
  buildSearchSummary,
} from '@search/utils/search-metadata'

type LoadedCatalogPage = Extract<CatalogPageView, { ok: true }>

/**
 * The fixture's filtered anime search, as a catalog page request. Page 1: the
 * fixture's page 3 may lie past the last page of the live catalog.
 */
export const showcaseCatalogState: CatalogState = {
  ...searchStateFixture,
  type: 'anime',
  page: 1,
}

/**
 * One catalog page, or `undefined` when a facet is unknown or nothing matched.
 *
 * @param state - The search to run (default: the fixture's filtered search)
 */
export const loadCatalogPage = async (
  state: CatalogState = showcaseCatalogState
): Promise<LoadedCatalogPage | undefined> => {
  const page = await searchPageService.loadCatalog(state)
  if (!page.ok || page.result.total === 0) return undefined
  return page
}

const pageCountOf = (total: number) =>
  Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE))

/** Heading, eyebrow and summary the route derives for a catalog page. */
const describePage = (state: CatalogState, page: LoadedCatalogPage) => {
  const { total } = page.result
  const chips = buildSearchChips(state, page.labels)
  const meta = buildSearchMetadata(
    state,
    { all: chips.map(({ label }) => label) },
    total
  )
  const summary = buildSearchSummary({
    total,
    page: state.page,
    pageCount: pageCountOf(total),
    chips,
  })
  const eyebrow = `Search / ${SEARCH_TYPE_LABELS[state.type]}`
  return { eyebrow, heading: meta.heading, summary }
}

/** {@link SearchHeader} of the fixture search's live page. */
export const loadHeader = async () => {
  const page = await loadCatalogPage()
  return page ? describePage(showcaseCatalogState, page) : undefined
}

/** {@link SearchResults} of the fixture search's live page. */
export const loadResults = async () => {
  const page = await loadCatalogPage()
  if (!page) return undefined
  const { heading } = describePage(showcaseCatalogState, page)
  const split = splitResults(page.result)
  const count = split.anime.length + split.characters.length + split.rows.length
  return count > 0 ? { heading, ...split, canList: true } : undefined
}

/** {@link SearchPagination} of the fixture search's live page. */
export const loadPagination = async () => {
  const page = await loadCatalogPage()
  if (!page) return undefined
  const { total } = page.result
  return {
    state: showcaseCatalogState,
    pageCount: pageCountOf(total),
    total,
    pageSize: SEARCH_PAGE_SIZE,
  }
}

/** {@link SearchToolbar} of the fixture search's live page. */
export const loadToolbar = async () => {
  const page = await loadCatalogPage()
  if (!page) return undefined
  return {
    state: showcaseCatalogState,
    total: page.result.total,
    pageSize: SEARCH_PAGE_SIZE,
    canToggleView: true,
  }
}

/**
 * {@link SearchEmpty} for the fixture search, with its filters counted from
 * the facets the live vocabulary resolves (the chips the route would show).
 */
export const loadEmpty = async () => {
  const state = showcaseCatalogState
  const facets = await searchFacetsService.resolve(state)
  if (!facets.ok) return undefined
  return {
    state,
    filterCount: buildSearchChips(state, facets.filters).length,
  }
}
