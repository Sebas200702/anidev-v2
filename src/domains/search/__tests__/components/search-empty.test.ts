/**
 * Unit tests for the empty-state copy and actions of the search page.
 *
 * @module domains/search/__tests__/components/search-empty
 */
import { describe, expect, it } from 'vitest'
import { buildEmptyView } from '@search/components/search-empty/view'
import type { SearchUrlState } from '@search/utils/search-url'

const state = (over: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

describe('buildEmptyView', () => {
  it('offers to clear the filters and to search every catalog', () => {
    const view = buildEmptyView(state({ q: 'zzz', format: ['tv'] }), 1)
    expect(view.title).toBe('Nothing matches these filters')
    expect(view.actions).toEqual([
      { label: 'Clear filters', href: '/search/anime/q-zzz', isPrimary: true },
      { label: 'Search all catalogs', href: '/search/all/q-zzz' },
    ])
  })

  it('names the query when no filter is applied', () => {
    const view = buildEmptyView(state({ q: 'zzz' }), 0)
    expect(view.title).toBe('No matches for “zzz”')
    expect(view.actions).toEqual([
      {
        label: 'Search all catalogs',
        href: '/search/all/q-zzz',
        isPrimary: true,
      },
    ])
  })

  it('has no catalog to widen to on the all page', () => {
    const view = buildEmptyView(state({ type: 'all', q: 'zzz' }), 0)
    expect(view.title).toBe('No matches for “zzz”')
    expect(view.actions).toEqual([])
  })

  it('sends a page past the end back to the first page', () => {
    const view = buildEmptyView(state({ q: 'zzz', page: 9 }), 0)
    expect(view.title).toBe('This page is past the last result')
    expect(view.actions).toEqual([
      { label: 'Back to page 1', href: '/search/anime/q-zzz', isPrimary: true },
    ])
  })
})
