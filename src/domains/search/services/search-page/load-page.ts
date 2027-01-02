/**
 * Data of the `/search` page route: the landing, the grouped `all` page or one
 * catalog page with its filter vocabulary.
 *
 * @module domains/search/services/search-page/load-page
 */
import { loadFilterVocabulary } from '@search/services/search-facets'
import { SEARCH_PAGE_SIZE } from '@search/constants'
import { isPastLastSearchPage } from '@search/utils/search-page-guards'
import type { SearchUrlState } from '@search/utils/search-url'
import { loadImagePage } from './image-page'
import { searchPageService } from './service'
import type { AllPageView, CatalogPageView, LandingView } from './types'

/** Filter lists of the page (empty until a catalog loads them). */
export type PageVocabulary = {
  genres: Awaited<ReturnType<typeof loadFilterVocabulary>>['genres']
  demographics: Awaited<ReturnType<typeof loadFilterVocabulary>>['demographics']
  counts?: Awaited<ReturnType<typeof loadFilterVocabulary>>['counts']
}

/** What the page route renders; `notFound` asks for a real 404. */
export type SearchPageData = {
  notFound?: true
  landing?: LandingView
  all?: AllPageView
  catalog?: CatalogPageView
  vocabulary: PageVocabulary
}

const tooShortData = async (
  state: SearchUrlState | null,
  data: SearchPageData
): Promise<SearchPageData> => {
  if (!state || state.type === 'all') return data
  const known = await searchPageService.hasKnownFacets({
    ...state,
    type: state.type,
  })
  return known ? data : { ...data, notFound: true }
}

/**
 * Loads what `state` needs (`null` = landing). A too-short query runs no
 * catalog query, but an unknown facet is still a 404; so is a page past the
 * last one. Infrastructure failures propagate to the caller.
 */
export const loadSearchPageData = async (
  state: SearchUrlState | null,
  {
    userId,
    isTooShort,
    size = SEARCH_PAGE_SIZE,
  }: { userId?: string; isTooShort: boolean; size?: number }
): Promise<SearchPageData> => {
  const data: SearchPageData = { vocabulary: { genres: [], demographics: [] } }
  if (isTooShort) return tooShortData(state, data)
  if (!state)
    return { ...data, landing: await searchPageService.loadLanding(userId) }
  if (state.type === 'all')
    return { ...data, all: await searchPageService.loadAll(state.q ?? '') }
  // Vocabularies do not depend on the results: load them alongside (an image
  // search narrows the counts to its matches, so it loads them after).
  const wantsVocabulary = state.type === 'anime' || state.type === 'manga'
  const request =
    wantsVocabulary && !state.img ? loadFilterVocabulary(state.type) : undefined
  request?.catch(() => undefined)
  const catalog = state.img
    ? await loadImagePage({ ...state, type: 'anime', img: state.img }, size)
    : await searchPageService.loadCatalog({ ...state, type: state.type }, size)
  if (
    !catalog.ok ||
    isPastLastSearchPage(state.page, catalog.result.total, size)
  ) {
    return { ...data, notFound: true }
  }
  const load =
    request ??
    (wantsVocabulary
      ? loadFilterVocabulary(state.type, catalog.image?.malIds)
      : undefined)
  return { ...data, catalog, vocabulary: load ? await load : data.vocabulary }
}
