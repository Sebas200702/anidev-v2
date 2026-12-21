/**
 * Filter vocabulary of a search page: genres, demographics and option counts.
 *
 * @module domains/search/services/search-facets/load-vocabulary
 */
import type { SearchType } from '@search/utils/search-url'
import { countFilterOptions } from './option-counts'
import { searchFacetsService } from './service'

/**
 * Loads the three lists together. With `malIds` (image search, S27) the counts
 * cover only that candidate set.
 */
export const loadFilterVocabulary = async (
  type: SearchType,
  malIds?: readonly number[]
) => {
  const [genres, demographics, counts] = await Promise.all([
    searchFacetsService.listGenres(),
    searchFacetsService.listDemographics(),
    countFilterOptions(type, malIds),
  ])
  return { genres, demographics, counts }
}
