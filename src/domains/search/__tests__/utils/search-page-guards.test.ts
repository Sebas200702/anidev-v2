/**
 * Guards the search page applies before it queries or renders.
 *
 * @module domains/search/__tests__/utils/search-page-guards
 */
import { describe, expect, it } from 'vitest'
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants'
import {
  isPastLastSearchPage,
  isSearchQueryTooShort,
} from '@search/utils/search-page-guards'

describe('isSearchQueryTooShort', () => {
  it('flags a query below the shared minimum', () => {
    expect(SEARCH_QUERY_MIN_LENGTH).toBe(3)
    expect(isSearchQueryTooShort('a')).toBe(true)
    expect(isSearchQueryTooShort('na')).toBe(true)
  })

  it('lets a long enough query and a browse (no query) through', () => {
    expect(isSearchQueryTooShort('abc')).toBe(false)
    expect(isSearchQueryTooShort(undefined)).toBe(false)
  })
})

describe('isPastLastSearchPage', () => {
  it('is false for page 1, even with no results', () => {
    expect(isPastLastSearchPage(1, 0, 24)).toBe(false)
  })

  it('is true past the last page and for any page of an empty list', () => {
    expect(isPastLastSearchPage(3, 32, 24)).toBe(true)
    expect(isPastLastSearchPage(2, 0, 24)).toBe(true)
  })

  it('is false on the last page', () => {
    expect(isPastLastSearchPage(2, 32, 24)).toBe(false)
    expect(isPastLastSearchPage(2, 25, 24)).toBe(false)
  })
})
