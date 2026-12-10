/**
 * Cache-key input of the character / staff search.
 *
 * @module domains/people/cache/people-cache/search-args
 */
import { compareCodePoints } from '@utils/string'

type SearchArgs = Record<string, unknown> & { sort?: string }

/**
 * Normalizes a validated search query for its cache key: list filters are
 * de-duplicated and sorted (`Main,Supporting` and `Supporting,Main` share a
 * key), empty lists and unset fields are dropped, and the default
 * `relevance` sort is left out, so a plain `{ query, page, limit }` search
 * keeps the key it had before filters existed.
 *
 * @param query - Validated search query
 * @returns Plain object for {@link peopleCacheKey}
 */
export const peopleSearchCacheArgs = (
  query: SearchArgs
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(query)
      .filter(([key, value]) => !(key === 'sort' && value === 'relevance'))
      .map(([key, value]) => [
        key,
        Array.isArray(value)
          ? [...new Set(value)].sort(compareCodePoints)
          : value,
      ])
      .filter(
        ([, value]) =>
          value !== undefined && !(Array.isArray(value) && !value.length)
      )
  )
