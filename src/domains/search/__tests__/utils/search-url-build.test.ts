/**
 * Unit tests for building and canonicalizing composed search URLs.
 *
 * @module domains/search/__tests__/utils/search-url-build
 */
import { describe, expect, it } from 'vitest'
import { buildSearchPath, canonicalSearchPath } from '@search/utils/search-url'

describe('buildSearchPath', () => {
  it('emits the canonical fixed order', () => {
    const path = buildSearchPath({
      type: 'anime',
      page: 2,
      scoreMin: 7,
      status: ['finished-airing'],
      genre: ['comedy', 'action'],
      format: [],
      q: 'Cowboy  Bebop',
    })
    expect(path).toBe(
      '/search/anime/q-cowboy-bebop/genre-action+comedy/status-finished-airing/score-7/page-2'
    )
  })

  it('places producer after format and before year', () => {
    const path = buildSearchPath({
      type: 'anime',
      genre: [],
      status: [],
      format: ['tv'],
      producer: [14, 2],
      year: 2004,
      page: 1,
    })
    expect(path).toBe('/search/anime/format-tv/producer-2+14/year-2004')
  })

  it('places the year range after year and before season', () => {
    const path = buildSearchPath({
      type: 'manga',
      genre: ['mystery'],
      status: [],
      format: [],
      yearFrom: 2020,
      yearTo: 2025,
      sort: 'popularity',
      page: 1,
    })
    expect(path).toBe(
      '/search/manga/genre-mystery/from-2020/to-2025/sort-popularity'
    )
    expect(canonicalSearchPath(['anime', 'to-2012', 'from-2000'])).toBe(
      '/search/anime/from-2000/to-2012'
    )
  })

  it('omits defaults (page 1, relevance with a query)', () => {
    const path = buildSearchPath({
      type: 'anime',
      q: 'x1',
      genre: [],
      status: [],
      format: [],
      sort: 'relevance',
      page: 1,
    })
    expect(path).toBe('/search/anime/q-x1')
  })

  it('returns the bare catalog for an empty state', () => {
    expect(
      buildSearchPath({
        type: 'anime',
        genre: [],
        status: [],
        format: [],
        page: 1,
      })
    ).toBe('/search/anime')
  })

  it('percent-encodes non-ASCII query text', () => {
    const path = buildSearchPath({
      type: 'anime',
      q: '進撃の巨人',
      genre: [],
      status: [],
      format: [],
      page: 1,
    })
    expect(path).toBe(`/search/anime/q-${encodeURIComponent('進撃の巨人')}`)
  })
})

describe('canonicalSearchPath', () => {
  it('rewrites out-of-order / messy segments to the canonical path', () => {
    expect(
      canonicalSearchPath([
        'anime',
        'page-1',
        'genre-comedy+action',
        'q-Cowboy_Bebop',
      ])
    ).toBe('/search/anime/q-cowboy-bebop/genre-action+comedy')
  })

  it('returns null for an invalid path', () => {
    expect(canonicalSearchPath(['anime', 'nope-1'])).toBeNull()
  })

  it('is idempotent', () => {
    const once = canonicalSearchPath(['anime', 'q-a-b', 'genre-x+y'])
    expect(once).not.toBeNull()
    const twice = canonicalSearchPath((once ?? '').split('/').slice(2))
    expect(twice).toBe(once)
  })
})
