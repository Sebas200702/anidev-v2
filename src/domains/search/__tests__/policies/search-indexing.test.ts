/**
 * Unit tests for the search indexing policy.
 *
 * @module domains/search/__tests__/policies/search-indexing
 */
import { describe, expect, it } from 'vitest'
import { getSearchIndexing } from '@search/policies/search-indexing'
import type { SearchUrlState } from '@search/utils/search-url'

const base: SearchUrlState = {
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
}

describe('getSearchIndexing', () => {
  it('indexes a facet page with results', () => {
    expect(
      getSearchIndexing({
        state: { ...base, genre: ['action'] },
        total: 40,
        runs: 0,
      })
    ).toEqual({ shouldIndex: true, reason: 'indexable' })
  })

  it('does not index zero results', () => {
    expect(getSearchIndexing({ state: base, total: 0, runs: 9 }).reason).toBe(
      'no-results'
    )
  })

  it('indexes up to page 5 and not beyond', () => {
    expect(
      getSearchIndexing({ state: { ...base, page: 5 }, total: 99, runs: 0 })
        .shouldIndex
    ).toBe(true)
    expect(
      getSearchIndexing({ state: { ...base, page: 6 }, total: 99, runs: 0 })
        .reason
    ).toBe('deep-page')
  })

  it('does not index 4+ facets', () => {
    const state = {
      ...base,
      genre: ['action'],
      status: ['finished-airing'],
      format: ['tv'],
      year: 2004,
    }
    expect(getSearchIndexing({ state, total: 3, runs: 0 }).reason).toBe(
      'too-many-facets'
    )
    expect(
      getSearchIndexing({
        state: { ...state, year: undefined },
        total: 3,
        runs: 0,
      }).shouldIndex
    ).toBe(true)
  })

  it('counts producer as a facet', () => {
    const state = {
      ...base,
      genre: ['action'],
      status: ['finished-airing'],
      producer: [14],
      year: 2004,
    }
    expect(getSearchIndexing({ state, total: 3, runs: 0 }).reason).toBe(
      'too-many-facets'
    )
  })

  it('counts a facet segment once however many values it joins', () => {
    const state = { ...base, genre: ['action', 'comedy', 'drama'] }
    expect(getSearchIndexing({ state, total: 3, runs: 0 }).shouldIndex).toBe(
      true
    )
  })

  it('needs 2 runs before a free-text search is indexed', () => {
    const state = { ...base, q: 'samurai' }
    expect(getSearchIndexing({ state, total: 8, runs: 1 }).reason).toBe(
      'unproven-query'
    )
    expect(getSearchIndexing({ state, total: 8, runs: 0 }).reason).toBe(
      'unproven-query'
    )
    expect(getSearchIndexing({ state, total: 8, runs: 2 }).shouldIndex).toBe(
      true
    )
  })
})

describe('getSearchIndexing — catalog facets', () => {
  it('counts the newer facets of every catalog', () => {
    const result = getSearchIndexing({
      state: {
        type: 'staff',
        genre: [],
        status: [],
        format: [],
        kind: ['voice-actor'],
        lang: ['japanese'],
        decade: 1990,
        min: 3,
        page: 1,
      },
      total: 10,
      runs: 0,
    })
    expect(result).toEqual({ shouldIndex: false, reason: 'too-many-facets' })
  })
})
