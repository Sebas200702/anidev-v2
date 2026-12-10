/**
 * Catalog-wide counts shown beside the filter options (`TV 8.7K`).
 *
 * @module domains/search/services/search-facets/option-counts
 * @remarks
 * Whole-catalog numbers, not faceted by the current filters: one cheap
 * grouped query per catalog, memoized in-process like the vocabularies.
 * Best effort — a failure only hides the counts.
 */
import { SEARCH_GENRE_VOCABULARY_TTL_MS } from '@search/constants'
import {
  searchFacetsRepository,
  type TitleFacetCounts,
} from '@search/repositories/search-facets'
import type { SearchType } from '@search/utils/search-url'
import { logger } from '@utils/logger-util'

const memo = new Map<string, { counts: TitleFacetCounts; expiresAt: number }>()

/** Option counts of `type`'s filters; `{}` for catalogs without them. */
export const countFilterOptions = async (
  type: SearchType
): Promise<TitleFacetCounts> => {
  if (type !== 'anime' && type !== 'manga') return {}
  const cached = memo.get(type)
  if (cached && cached.expiresAt > Date.now()) return cached.counts
  try {
    const counts = await searchFacetsRepository.countTitleFacets(type)
    memo.set(type, {
      counts,
      expiresAt: Date.now() + SEARCH_GENRE_VOCABULARY_TTL_MS,
    })
    return counts
  } catch (error) {
    logger.warn({ error, type }, '[SEARCH_FACETS] option counts unavailable')
    return {}
  }
}

/** Drops the memoized counts (tests). */
export const resetFilterOptionCounts = (): void => memo.clear()
