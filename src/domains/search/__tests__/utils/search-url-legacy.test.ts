/**
 * Unit tests for mapping legacy query strings and the GET filter form to a
 * composed search state.
 *
 * @module domains/search/__tests__/utils/search-url-legacy
 */
import { describe, expect, it } from 'vitest'
import { legacyQueryToSearchState } from '@search/utils/search-url'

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

describe('legacyQueryToSearchState without a search', () => {
  it.each(['utm_source=x', 'lang=es', 'q='])(
    'points ?%s at the landing',
    (query) => {
      const state = legacyQueryToSearchState(new URLSearchParams(query))
      expect(state).toMatchObject({ type: 'all', page: 1 })
      expect(state.q).toBeUndefined()
    }
  )

  it.each(['q=naruto', 'genre=Action', 'type=anime', 'type=TV'])(
    'keeps ?%s in the anime catalog',
    (query) => {
      const state = legacyQueryToSearchState(new URLSearchParams(query))
      expect(state.type).toBe('anime')
    }
  )
})

describe('legacyQueryToSearchState (filter form)', () => {
  it('reads every catalog key from the GET form', () => {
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

  it('drops keys the catalog does not take and blank fields', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('type=magazines&genre=Drama&min=&status=publishing')
    )
    expect(state).toMatchObject({ type: 'magazines', status: ['publishing'] })
    expect(state.genre).toEqual([])
    expect(state.min).toBeUndefined()
  })

  it('keeps the all page for a query', () => {
    expect(
      legacyQueryToSearchState(new URLSearchParams('type=all&q=frieren'))
    ).toMatchObject({ type: 'all', q: 'frieren' })
  })
})

describe('legacyQueryToSearchState — score slider', () => {
  it('reads a slider left at 0 as any score', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('type=anime&score=0&format=tv')
    )
    expect(state.scoreMin).toBeUndefined()
    expect(state.format).toEqual(['tv'])
  })

  it('reads the From / To form fields as a year range', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams('type=manga&from=2013&to=2019')
    )
    expect(state).toMatchObject({ type: 'manga', yearFrom: 2013, yearTo: 2019 })
  })
})

describe('legacyQueryToSearchState with an image (S27)', () => {
  const img =
    'auto-eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'

  it('keeps img with the filters of the GET form', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams(`type=anime&q=&format=TV&img=${img}`)
    )
    expect(state).toMatchObject({ type: 'anime', img, format: ['tv'] })
    expect(state.q).toBeUndefined()
  })

  it('lets a typed query replace the image', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams(`type=anime&q=berserk&img=${img}`)
    )
    expect(state).toMatchObject({ q: 'berserk' })
    expect(state.img).toBeUndefined()
  })

  it('drops img outside the anime catalog', () => {
    const state = legacyQueryToSearchState(
      new URLSearchParams(`type=manga&img=${img}`)
    )
    expect(state.img).toBeUndefined()
  })
})
