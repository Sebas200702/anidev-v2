/**
 * Unit tests for the search page summary line.
 *
 * @module domains/search/__tests__/utils/search-summary
 */
import { describe, expect, it } from 'vitest'
import { buildSearchSummary } from '@search/utils/search-metadata'

const chip = (facet: string) => ({ facet, label: '', href: '', value: '' })

describe('buildSearchSummary', () => {
  it('lists the filtered facets once each', () => {
    expect(
      buildSearchSummary({
        total: 12,
        page: 1,
        pageCount: 1,
        chips: [chip('Studio'), chip('Format'), chip('Format'), chip('Score')],
      })
    ).toBe('12 results · filtered by studio, format and score')
  })

  it('names the page after the first and the catalogs on All', () => {
    expect(
      buildSearchSummary({ total: 2400, page: 3, pageCount: 100, chips: [] })
    ).toBe('2,400 results · page 3 of 100')
    expect(
      buildSearchSummary({
        total: 240,
        page: 1,
        pageCount: 1,
        chips: [],
        catalogs: 9,
      })
    ).toBe('240 results · 9 catalogs · best match first')
    expect(
      buildSearchSummary({ total: 0, page: 1, pageCount: 1, chips: [] })
    ).toBe('No results')
  })
})
