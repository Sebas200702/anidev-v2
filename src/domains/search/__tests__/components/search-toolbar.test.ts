/**
 * Unit tests for the results toolbar view model.
 *
 * @module domains/search/__tests__/components/search-toolbar
 */
import { describe, expect, it } from 'vitest'
import { buildToolbarView } from '@search/components/search-toolbar/view'
import type { SearchUrlState } from '@search/utils/search-url'

const state = (over: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

describe('buildToolbarView', () => {
  it('states the range shown on this page', () => {
    expect(buildToolbarView(state({ page: 2 }), 30, 24).range).toBe('25–30')
    expect(buildToolbarView(state({}), 0, 24).range).toBe('0')
  })

  it('links every sort, marking the current one', () => {
    const { sorts, current } = buildToolbarView(
      state({ format: ['tv'], sort: 'score', page: 3 }),
      100,
      24
    )
    expect(current).toBe('Highest score')
    expect(sorts[0]).toEqual({
      key: 'default',
      label: 'Default',
      href: '/search/anime/format-tv',
      isCurrent: false,
    })
    expect(sorts.map(({ key }) => key)).toContain('score')
    expect(sorts.find(({ isCurrent }) => isCurrent)?.href).toBe(
      '/search/anime/format-tv/sort-score'
    )
  })

  it('calls the query order "Best match" when there is a query', () => {
    const { sorts, current } = buildToolbarView(state({ q: 'frieren' }), 4, 24)
    expect(current).toBe('Best match')
    expect(sorts[0]).toMatchObject({ label: 'Best match', isCurrent: true })
  })
})
