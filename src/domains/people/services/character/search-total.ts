/**
 * Total of a character search, cached when it is a query-less browse.
 *
 * @module domains/people/services/character/search-total
 */
import { CacheTtl } from '@lib/cache/config'
import {
  peopleCacheKey,
  peopleSearchCacheArgs,
  withPeopleCache,
} from '@people/cache/people-cache'
import { CHARACTER_BROWSE_COUNT_CACHE_VIEW } from '@people/constants'
import { characterSearchRepository } from '@people/repositories/character-search'
import type { CharacterSearchQuery } from '@people/types'

type CountFilters = Pick<CharacterSearchQuery, 'query' | 'role' | 'language'>

/**
 * Total of a search. A query-less browse total depends only on the
 * `role` / `language` filters and the catalog moves slowly, so it is cached
 * on its own for a day (every page and sort shares it); a text search total
 * rides the cached page.
 */
export const searchTotal = async (filters: CountFilters): Promise<number> => {
  if (filters.query) return characterSearchRepository.count(filters)
  const { value } = await withPeopleCache(
    peopleCacheKey(
      'character',
      CHARACTER_BROWSE_COUNT_CACHE_VIEW,
      peopleSearchCacheArgs({ role: filters.role, language: filters.language })
    ),
    CacheTtl.Long,
    () => characterSearchRepository.count(filters)
  )
  return value
}
