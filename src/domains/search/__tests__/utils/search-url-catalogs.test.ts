/**
 * Unit tests for the per-catalog facets of the composed search-URL codec.
 *
 * @module domains/search/__tests__/utils/search-url-catalogs
 */
import { describe, expect, it } from 'vitest'
import {
  buildSearchPath,
  canonicalSearchPath,
  parseSearchPath,
} from '@search/utils/search-url'

const parse = (path: string) =>
  parseSearchPath(path.split('/').filter(Boolean).slice(1))

const stateOf = (path: string) => {
  const result = parse(path)
  if (!result.ok) throw new Error(`invalid: ${path}`)
  return result.state
}

describe('search-url catalogs', () => {
  it('accepts every catalog plus "all"', () => {
    for (const type of [
      'all',
      'anime',
      'manga',
      'music',
      'characters',
      'artists',
      'staff',
      'studios',
      'magazines',
    ]) {
      expect(parse(`/search/${type}/q-frieren`).ok).toBe(true)
    }
  })

  it('keeps "all" to a query only', () => {
    expect(parse('/search/all/q-frieren/page-2').ok).toBe(false)
    expect(parse('/search/all/q-frieren/genre-drama').ok).toBe(false)
  })

  it('parses manga facets: demographic, magazine, score, year', () => {
    expect(
      stateOf(
        '/search/manga/demo-shounen/magazine-83+11/score-8/year-2020/format-manga'
      )
    ).toMatchObject({
      type: 'manga',
      demo: ['shounen'],
      magazine: [11, 83],
      scoreMin: 8,
      year: 2020,
      format: ['manga'],
    })
  })

  it('parses music facets with closed theme types', () => {
    expect(
      stateOf('/search/music/format-op/listen-spotify+apple/year-2023')
    ).toMatchObject({
      format: ['op'],
      listen: ['apple', 'spotify'],
      year: 2023,
    })
    expect(parse('/search/music/format-tv').ok).toBe(false)
    expect(parse('/search/music/listen-deezer').ok).toBe(false)
  })

  it('parses people facets: role, language, kind, decade', () => {
    expect(
      stateOf('/search/characters/role-main/lang-japanese+english')
    ).toMatchObject({ role: ['main'], lang: ['english', 'japanese'] })
    expect(
      stateOf('/search/staff/kind-voice-actor/lang-japanese/decade-1990')
    ).toMatchObject({ kind: ['voice-actor'], decade: 1990 })
    expect(parse('/search/characters/role-studio').ok).toBe(false)
    expect(parse('/search/staff/decade-1995').ok).toBe(false)
  })

  it('parses company facets: role, minimum titles, active magazines', () => {
    expect(
      stateOf('/search/studios/role-studio/min-50/decade-1970/sort-titles')
    ).toMatchObject({ role: ['studio'], min: 50, decade: 1970, sort: 'titles' })
    expect(stateOf('/search/magazines/status-publishing/min-10')).toMatchObject(
      { status: ['publishing'], min: 10 }
    )
    expect(parse('/search/magazines/status-finished').ok).toBe(false)
  })

  it('validates sort per catalog', () => {
    expect(parse('/search/characters/sort-favorites').ok).toBe(true)
    expect(parse('/search/artists/sort-songs').ok).toBe(true)
    expect(parse('/search/characters/sort-score').ok).toBe(false)
    expect(parse('/search/staff/sort-relevance').ok).toBe(false)
  })

  it('rejects keys a catalog does not filter on', () => {
    expect(parse('/search/characters/genre-drama').ok).toBe(false)
    expect(parse('/search/anime/listen-spotify').ok).toBe(false)
    expect(parse('/search/music/season-fall').ok).toBe(false)
  })

  it('allows browsing any catalog without a query', () => {
    const state = stateOf('/search/staff/kind-voice-actor')
    expect(state.type).toBe('staff')
    expect(state.q).toBeUndefined()
  })

  it('builds the canonical order for the new keys', () => {
    expect(
      canonicalSearchPath([
        'staff',
        'decade-1990',
        'lang-japanese',
        'kind-voice-actor',
        'q-tanezaki',
      ])
    ).toBe(
      '/search/staff/q-tanezaki/kind-voice-actor/lang-japanese/decade-1990'
    )
    expect(
      buildSearchPath({
        type: 'manga',
        genre: [],
        status: [],
        format: [],
        demo: ['shounen'],
        magazine: [83, 11],
        page: 1,
      })
    ).toBe('/search/manga/demo-shounen/magazine-11+83')
  })
})

describe('legacyQueryToSearchState (filter form)', () => {
  it('reads every catalog key from the GET form', async () => {
    const { legacyQueryToSearchState } = await import(
      '@search/utils/search-url'
    )
    const state = legacyQueryToSearchState(
      new URLSearchParams(
        'type=staff&q=tanezaki&kind=voice-actor&lang=Japanese&lang=Portuguese (BR)&decade=1990&sort=favorites'
      )
    )
    expect(state).toMatchObject({
      type: 'staff',
      q: 'tanezaki',
      kind: ['voice-actor'],
      lang: ['japanese', 'portuguese-br'],
      decade: 1990,
      sort: 'favorites',
    })
  })

  it('drops keys the catalog does not take and blank fields', async () => {
    const { legacyQueryToSearchState } = await import(
      '@search/utils/search-url'
    )
    const state = legacyQueryToSearchState(
      new URLSearchParams('type=magazines&genre=Drama&min=&status=publishing')
    )
    expect(state).toMatchObject({ type: 'magazines', status: ['publishing'] })
    expect(state.genre).toEqual([])
    expect(state.min).toBeUndefined()
  })

  it('keeps the all page for a query', async () => {
    const { legacyQueryToSearchState } = await import(
      '@search/utils/search-url'
    )
    expect(
      legacyQueryToSearchState(new URLSearchParams('type=all&q=frieren'))
    ).toMatchObject({ type: 'all', q: 'frieren' })
  })
})

describe('legacyQueryToSearchState — score slider', () => {
  it('reads a slider left at 0 as any score', async () => {
    const { legacyQueryToSearchState } = await import(
      '@search/utils/search-url'
    )
    const state = legacyQueryToSearchState(
      new URLSearchParams('type=anime&score=0&format=tv')
    )
    expect(state.scoreMin).toBeUndefined()
    expect(state.format).toEqual(['tv'])
  })
})
