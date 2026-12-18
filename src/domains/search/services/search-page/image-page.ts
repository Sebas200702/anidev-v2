/**
 * Loader of the image search page: `/search/anime/img-<id>` (S27).
 *
 * @module domains/search/services/search-page/image-page
 */
import { mapAnimeFilters } from '@anime/mappers/anime-filters'
import { SEARCH_PAGE_SIZE } from '@search/constants'
import {
  type CatalogState,
  mapCatalogRequest,
} from '@search/mappers/catalog-request'
import { imageCandidatesRepository } from '@search/repositories/image-candidates'
import {
  hydrateAnimeCards,
  readResultById,
} from '@search/services/image-search'
import { buildImageCandidates } from '@search/services/image-search/image-candidates'
import { searchFacetsService } from '@search/services/search-facets'
import { getFeaturedResult } from './featured'
import type { CatalogPageView } from './types'

/**
 * Not part of {@link searchPageService} nor of the barrel: it needs the
 * database, which the text-search loaders do not load.
 *
 * Reads the stored answer of `state.img` and lists its candidates (franchise
 * primary, watch order, matches) as an anime page, so filters, sort and
 * paging work like the text search. Default order is the candidate rank; the
 * first card of page 1 is the featured best match.
 *
 * @remarks
 * Nothing is cached here: the stored answer expires on its own and a page
 * is a handful of rows. An expired or unknown id is an empty page.
 */
export const loadImagePage = async (
  state: CatalogState & { img: string }
): Promise<CatalogPageView> => {
  const facets = await searchFacetsService.resolve(state)
  if (!facets.ok) return { ok: false }
  const stored = await readResultById(state.img)
  const malIds = stored ? buildImageCandidates(stored) : []
  const base = {
    labels: facets.filters,
    isStale: false,
    image: { result: stored, malIds },
  }
  if (malIds.length === 0) {
    return { ok: true, result: { type: 'anime', list: [], total: 0 }, ...base }
  }
  const request = mapCatalogRequest(state, facets.filters, SEARCH_PAGE_SIZE)
  if (request.type !== 'anime') return { ok: false }
  const { rows, total } = await imageCandidatesRepository.list({
    malIds,
    filters: mapAnimeFilters(request.params),
    byCandidateOrder: !state.sort || state.sort === 'relevance',
    page: state.page,
    limit: SEARCH_PAGE_SIZE,
  })
  const list = await hydrateAnimeCards(rows)
  const featured =
    state.page === 1 ? await getFeaturedResult('anime', list) : undefined
  return { ok: true, result: { type: 'anime', list, total }, featured, ...base }
}
