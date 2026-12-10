/**
 * Unit tests for the composed search-URL codec.
 *
 * @module domains/search/__tests__/utils/search-url
 */
import { describe, expect, it } from 'vitest'
import {
  buildSearchPath,
  canonicalSearchPath,
  legacyQueryToSearchState,
  parseSearchPath,
} from '@search/utils/search-url'

const parse = (path: string) =>
  parseSearchPath(path.split('/').filter(Boolean).slice(1))

describe('parseSearchPath', () => {
  it('parses type, query and facets', () => {
    const result = parse(
      '/search/anime/q-samurai/genre-action/status-finished-airing/score-7'
    )
    expect(result).toEqual({
      ok: true,
      state: {
        type: 'anime',
        q: 'samurai',
        genre: ['action'],
        status: ['finished-airing'],
        format: [],
        scoreMin: 7,
        page: 1,
      },
    })
  })

  it('turns hyphens of the query slug into spaces', () => {
    const result = parse('/search/anime/q-cowboy-bebop')
    expect(result.ok && result.state.q).toBe('cowboy bebop')
  })

  it('splits, sorts and dedupes multi-value facets on "+"', () => {
    const result = parse('/search/anime/genre-comedy+action+comedy')
    expect(result.ok && result.state.genre).toEqual(['action', 'comedy'])
  })

  it('parses producer ids, sorted and deduped', () => {
    const result = parse('/search/anime/producer-14+2+14')
    expect(result.ok && result.state.producer).toEqual([2, 14])
  })

  it.each([
    ['non-numeric producer', '/search/anime/producer-sunrise'],
    ['producer id out of int32 range', '/search/anime/producer-99999999999'],
    ['producer on a non-anime catalog', '/search/manga/q-a/producer-1'],
  ])('rejects %s', (_label, path) => {
    expect(parse(path)).toEqual({ ok: false })
  })

  it('accepts segments in any order', () => {
    const a = parse('/search/anime/genre-action/q-berserk')
    const b = parse('/search/anime/q-berserk/genre-action')
    expect(a).toEqual(b)
  })

  it('parses year, season, sort and page', () => {
    const result = parse(
      '/search/anime/q-naruto/year-2002/season-fall/sort-score/page-3'
    )
    expect(result.ok && result.state).toMatchObject({
      year: 2002,
      season: 'fall',
      sort: 'score',
      page: 3,
    })
  })

  it.each([
    ['unknown type', '/search/podcasts/q-a'],
    ['unknown key', '/search/anime/mood-sad'],
    ['duplicated key', '/search/anime/q-a/q-b'],
    ['empty value', '/search/anime/q-'],
    ['bad page', '/search/anime/page-0'],
    ['bad score', '/search/anime/score-11'],
    ['bad season', '/search/anime/season-monsoon'],
    ['relevance sort without query', '/search/anime/sort-relevance'],
    [
      'facet a catalog does not filter on',
      '/search/characters/q-ab/genre-action',
    ],
  ])('rejects %s', (_label, path) => {
    expect(parse(path)).toEqual({ ok: false })
  })

  it('rejects an empty segment list', () => {
    expect(parseSearchPath([])).toEqual({ ok: false })
  })
})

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

describe('legacyQueryToSearchState', () => {
  it('maps the old ?query=&genre= contract', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams(
        'query=Cowboy Bebop&genre=Action,Sci-Fi&status=Finished Airing&scoreMin=7&page=2'
      )
    )
    expect(state).toMatchObject({
      type: 'anime',
      q: 'cowboy bebop',
      genre: ['action', 'sci-fi'],
      status: ['finished-airing'],
      scoreMin: 7,
      page: 2,
    })
  })

  it('reads the format facet from ?format= without confusing the catalog', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('q=a&type=anime&format=TV&format=Movie')
    )
    expect(state).toMatchObject({ type: 'anime', format: ['movie', 'tv'] })
  })

  it('maps the old ?producer= link', () => {
    const state = legacyQueryToSearchState(new URLSearchParams('producer=14,2'))
    expect(state.producer).toEqual([2, 14])
  })

  it('drops a malformed ?producer=', () => {
    const state = legacyQueryToSearchState(new URLSearchParams('producer=abc'))
    expect(state.producer).toBeUndefined()
  })

  it('accepts q and type from the new query contract', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('q=berserk&type=manga')
    )
    expect(state).toMatchObject({ type: 'manga', q: 'berserk' })
  })

  it('drops invalid values instead of throwing', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('scoreMin=abc&page=-4&type=podcasts')
    )
    expect(state).toMatchObject({ type: 'anime', page: 1 })
    expect(state.scoreMin).toBeUndefined()
  })
})
