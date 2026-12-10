/**
 * Unit tests for the catalog order of the grouped `all` page.
 *
 * @module domains/search/__tests__/services/search-all-rank
 */
import { describe, expect, it } from 'vitest'
import { rankAllGroups } from '@search/services/search-page/rank'

const group = (type: string, list: unknown[]) =>
  ({ type, total: list.length, list, isError: false }) as never

describe('rankAllGroups', () => {
  it('puts the catalog whose top hit matches best first', () => {
    const ranked = rankAllGroups('aimer', [
      group('anime', [{ malId: 1, title: 'Kimetsu no Yaiba' }]),
      group('artists', [{ id: 7, name: 'Aimer', songs: 42 }]),
      group('characters', [{ malId: 3, name: 'Aimer Fan' }]),
    ])
    expect(ranked.map(({ type }) => type)).toEqual([
      'artists',
      'characters',
      'anime',
    ])
  })

  it('keeps the catalog order on ties and empty catalogs last', () => {
    const ranked = rankAllGroups('x', [
      group('anime', []),
      group('manga', [{ malId: 2, title: 'Nothing' }]),
      group('music', [{ id: 4, title: 'Nope' }]),
    ])
    expect(ranked.map(({ type }) => type)).toEqual(['manga', 'music', 'anime'])
  })
})
