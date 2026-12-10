/**
 * Unit tests for the icons of the filter groups and top-result facts.
 *
 * @module domains/search/__tests__/components/search-icons
 */
import { describe, expect, it } from 'vitest'
import { FILTER_GROUP_ICONS } from '@search/components/search-filters/group-icons'
import { buildFilterGroups } from '@search/components/search-filters/groups'
import { getFactIcon } from '@search/components/search-top-result/fact-icons'
import { CATALOG_SEARCH_TYPES } from '@search/constants'
import type { SearchUrlState } from '@search/utils/search-url'

const state = (type: SearchUrlState['type']): SearchUrlState => ({
  type,
  genre: [],
  status: [],
  format: [],
  page: 1,
  producer: [1],
  magazine: [2],
})

describe('FILTER_GROUP_ICONS', () => {
  it('has an icon for every filter group of every catalog', () => {
    const vocab = { genres: ['Action'], demographics: ['Shounen'] }
    for (const type of CATALOG_SEARCH_TYPES) {
      for (const { name } of buildFilterGroups(state(type), vocab)) {
        expect(FILTER_GROUP_ICONS[name], `${type}:${name}`).toBeDefined()
      }
    }
  })
})

describe('getFactIcon', () => {
  it('gives the known facts an icon', () => {
    for (const label of [
      'Season',
      'Episodes',
      'Studio',
      'Aired',
      'Established',
    ])
      expect(getFactIcon(label), label).toBeDefined()
  })

  it('leaves an unknown fact without one', () => {
    expect(getFactIcon('Whatever')).toBeUndefined()
  })
})
