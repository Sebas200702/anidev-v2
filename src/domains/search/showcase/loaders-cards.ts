/**
 * Data loaders for the search result cards and page views (top result,
 * landing, all sections).
 *
 * @module domains/search/showcase/loaders-cards
 * @remarks
 * Cards come from the first browse page of their catalog — the page
 * `/search/<catalog>` renders — and `?id=` picks a hit on that page (first hit
 * otherwise). Executed by the route, which falls back to the fixture.
 */
import { splitResults } from '@search/components/search-results'
import { buildTopResultView } from '@search/components/search-top-result'
import { SEARCH_TYPE_LABELS, SEARCH_UNFILTERED_FACETS } from '@search/constants'
import type { CatalogRequestType } from '@search/mappers/catalog-request'
import type { ShowcaseLoadOptions } from '@components/showcase'
import { searchPageService } from '@search/services/search-page'
import { SHOWCASE_SEARCH_QUERY } from './constants'
import { loadCatalogPage } from './loaders'

/** The first page of `type` with no keyword or filter. */
const loadBrowsePage = (type: CatalogRequestType) =>
  loadCatalogPage({ ...SEARCH_UNFILTERED_FACETS, type })

/** {@link SearchCharacterCard}: the browse hit matching `?id=`, or the first. */
export const loadCharacterCard = async ({ recordId }: ShowcaseLoadOptions) => {
  const page = await loadBrowsePage('characters')
  if (page?.result.type !== 'characters') return undefined
  const { list } = page.result
  const character = list.find(({ malId }) => malId === recordId) ?? list.at(0)
  return character ? { character } : undefined
}

/**
 * Builds a row-card loader for one catalog.
 *
 * @param type - Catalog whose browse page supplies the rows
 * @returns A loader yielding `{ row }`: the hit `${type}-${id}` for `?id=`, or
 * the first row
 */
export const loadRowCard =
  (type: CatalogRequestType) =>
  async ({ recordId }: ShowcaseLoadOptions) => {
    const page = await loadBrowsePage(type)
    if (!page) return undefined
    const { rows } = splitResults(page.result)
    const row =
      rows.find(({ id }) => id === `${type}-${recordId}`) ?? rows.at(0)
    return row ? { row } : undefined
  }

/** {@link SearchTopResult} of the live `all` page for the showcase query. */
export const loadTopResult = async () => {
  const { featured } = await searchPageService.loadAll(SHOWCASE_SEARCH_QUERY)
  if (!featured) return undefined
  const why = `${SEARCH_TYPE_LABELS[featured.type]} · best match`
  const view = buildTopResultView(featured, 'Top match', why)
  return view ? { view } : undefined
}

/**
 * {@link SearchLanding} as an anonymous visitor sees it; the fixture when no
 * catalog could be counted (the catalog store is down).
 */
export const loadLanding = async () => {
  const view = await searchPageService.loadLanding()
  const isCounted = view.counts.some(({ total }) => total !== null)
  return isCounted ? { view } : undefined
}

/** {@link SearchAllSections} of the live `all` page for the showcase query. */
export const loadAllSections = async () => {
  const q = SHOWCASE_SEARCH_QUERY
  const { groups } = await searchPageService.loadAll(q)
  const hasHits = groups.some(({ list }) => list.length > 0)
  return hasHits ? { q, groups } : undefined
}
