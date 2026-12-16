/**
 * Unit tests for the composed search-URL codec.
 *
 * @module domains/search/__tests__/utils/search-url
 */
import { describe, expect, it } from 'vitest'
import { parseSearchPath } from '@search/utils/search-url'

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

  it('parses an inclusive year range and keeps the single year', () => {
    const range = parse('/search/manga/genre-mystery/from-2020/to-2025')
    expect(range.ok && range.state).toMatchObject({
      yearFrom: 2020,
      yearTo: 2025,
    })
    const open = parse('/search/music/from-2013')
    expect(open.ok && open.state).toMatchObject({ yearFrom: 2013 })
    const single = parse('/search/anime/year-2002')
    expect(single.ok && single.state).toMatchObject({ year: 2002 })
    expect(single.ok && single.state.yearFrom).toBeUndefined()
  })

  it.each([
    ['unknown type', '/search/podcasts/q-a'],
    ['unknown key', '/search/anime/mood-sad'],
    ['duplicated key', '/search/anime/q-a/q-b'],
    ['empty value', '/search/anime/q-'],
    ['bad page', '/search/anime/page-0'],
    ['bad score', '/search/anime/score-11'],
    ['bad season', '/search/anime/season-monsoon'],
    ['range start after its end', '/search/anime/from-2020/to-2010'],
    ['bad range year', '/search/anime/from-1800'],
    ['range on a catalog without years', '/search/staff/from-2000'],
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
