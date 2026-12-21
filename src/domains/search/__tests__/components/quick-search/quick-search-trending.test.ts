/**
 * Unit tests for the quick-search trending chips payload parsing.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-trending
 */
import { describe, expect, it } from 'vitest'
import { toTrendChips } from '@search/components/quick-search/idle/trending'

describe('toTrendChips', () => {
  it('maps each entry to its query, tab and catalog label', () => {
    expect(
      toTrendChips([
        { type: 'anime', query: 'frieren', href: '/search/anime/q-frieren' },
        {
          type: 'characters',
          query: 'nami',
          href: '/search/characters/q-nami',
        },
      ])
    ).toEqual([
      { query: 'frieren', scope: 'anime', label: 'Anime' },
      { query: 'nami', scope: 'characters', label: 'Characters' },
    ])
  })

  it('skips unknown catalogs and empty queries', () => {
    expect(
      toTrendChips([
        { type: 'podcasts', query: 'x' },
        { type: 'manga', query: '' },
        null,
      ])
    ).toEqual([])
  })

  it('answers empty for a non-array payload', () => {
    expect(toTrendChips(undefined)).toEqual([])
    expect(toTrendChips({ data: [] })).toEqual([])
  })
})
