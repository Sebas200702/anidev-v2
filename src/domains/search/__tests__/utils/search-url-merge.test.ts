/**
 * Unit tests for merging query parameters into a path-derived search state.
 *
 * @module domains/search/__tests__/utils/search-url-merge
 */
import { describe, expect, it } from 'vitest'
import {
  buildSearchPath,
  mergeQueryIntoSearchState,
  parseSearchPath,
} from '@search/utils/search-url'

const stateOf = (...segments: string[]) => {
  const parsed = parseSearchPath(segments)
  if (!parsed.ok) throw new Error('invalid fixture path')
  return parsed.state
}
const merged = (segments: string[], query: string) =>
  buildSearchPath(
    mergeQueryIntoSearchState(stateOf(...segments), new URLSearchParams(query))
  )

describe('mergeQueryIntoSearchState', () => {
  it('adds ?q= to a catalog path (/search/characters?q=levi)', () => {
    expect(merged(['characters'], 'q=levi')).toBe('/search/characters/q-levi')
  })

  it('adds ?q= to an anime path (/search/anime?q=naruto)', () => {
    expect(merged(['anime'], 'q=naruto')).toBe('/search/anime/q-naruto')
  })

  it('overrides single values and unions list values', () => {
    expect(
      merged(['anime', 'q-bebop', 'genre-action'], 'q=naruto&genre=comedy')
    ).toBe('/search/anime/q-naruto/genre-action+comedy')
  })

  it('keeps the path catalog when ?type= names another catalog', () => {
    expect(merged(['manga'], 'type=anime&q=berserk')).toBe(
      '/search/manga/q-berserk'
    )
  })

  it('drops query values the path type would reject, keeping the rest', () => {
    expect(merged(['characters'], 'q=levi&genre=action')).toBe(
      '/search/characters/q-levi'
    )
  })

  it('leaves the state unchanged for unknown or empty params', () => {
    expect(merged(['anime', 'q-bebop'], 'utm_source=x&foo=bar')).toBe(
      '/search/anime/q-bebop'
    )
    expect(merged(['anime'], '')).toBe('/search/anime')
  })
})
