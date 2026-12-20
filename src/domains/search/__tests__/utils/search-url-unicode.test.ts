/**
 * Non-ASCII queries survive the composed search URL round trip.
 *
 * @module domains/search/__tests__/utils/search-url-unicode
 */
import { describe, expect, it } from 'vitest'
import {
  buildSearchPath,
  canonicalSearchPath,
  parseSearchPath,
} from '@search/utils/search-url'

const parsedQuery = (segment: string) => {
  const result = parseSearchPath(['anime', segment])
  return result.ok ? result.state.q : undefined
}

describe('non-ASCII search queries', () => {
  it.each([
    ['pok%C3%A9mon', 'pokémon'],
    ['pok%c3%a9mon', 'pokémon'],
    ['%E6%97%A5%E6%9C%AC%E8%AA%9E', '日本語'],
    ['%D0%BF%D1%80%D0%B8%D0%B2%D0%B5%D1%82', 'привет'],
    ['pokémon', 'pokémon'],
  ])('q-%s reads as %s', (value, expected) => {
    expect(parsedQuery(`q-${value}`)).toBe(expected)
  })

  it('builds a percent-encoded path that is its own canonical form', () => {
    const path = buildSearchPath({
      type: 'anime',
      q: 'Pokémon',
      genre: [],
      status: [],
      format: [],
      page: 1,
    })
    expect(path).toBe('/search/anime/q-pok%C3%A9mon')
    expect(canonicalSearchPath(['anime', 'q-pok%C3%A9mon'])).toBe(path)
  })

  it('keeps ASCII queries unchanged', () => {
    expect(canonicalSearchPath(['anime', 'q-naruto-shippuden'])).toBe(
      '/search/anime/q-naruto-shippuden'
    )
  })

  it('does not throw on a malformed escape', () => {
    expect(() => parsedQuery('q-100%')).not.toThrow()
    expect(parsedQuery('q-100%')).toBe('100')
  })
})
