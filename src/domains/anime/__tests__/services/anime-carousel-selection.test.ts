/**
 * Tests for the carousel draw helpers.
 *
 * @module domains/anime/__tests__/services/anime-carousel-selection
 * @remarks
 * `random` is injected, so every branch is driven deterministically.
 */
import { CAROUSEL_GENRE_POOL, CAROUSEL_YEAR_WINDOWS } from '@anime/constants'
import {
  pickCarouselCriteria,
  relaxCarouselCriteria,
  toCarouselTheme,
} from '@anime/services/anime-carousel/selection'
import { describe, expect, it } from 'vitest'

/** Returns a `random` that yields the given values in order. */
const sequence = (...values: number[]) => {
  let index = 0
  return () => values[index++ % values.length]
}

describe('pickCarouselCriteria', () => {
  it('always picks a genre from the pool', () => {
    expect(pickCarouselCriteria(sequence(0, 0.99)).genreId).toBe(
      CAROUSEL_GENRE_POOL[0].id
    )
    expect(pickCarouselCriteria(sequence(0.999, 0.99)).genreId).toBe(
      CAROUSEL_GENRE_POOL.at(-1)?.id
    )
  })

  it('adds a year window when the coin lands under the chance', () => {
    const criteria = pickCarouselCriteria(sequence(0, 0.1, 0))

    expect(criteria.years).toEqual(CAROUSEL_YEAR_WINDOWS[0])
  })

  it('skips the year window otherwise', () => {
    const criteria = pickCarouselCriteria(sequence(0, 0.9))

    expect(criteria.years).toBeUndefined()
  })
})

describe('relaxCarouselCriteria', () => {
  it('drops the years, then the genre', () => {
    const years = { from: 2005, to: 2012 }

    expect(relaxCarouselCriteria({ genreId: 1, years })).toEqual([
      { genreId: 1, years },
      { genreId: 1 },
      {},
    ])
  })

  it('skips steps that would repeat a query', () => {
    expect(relaxCarouselCriteria({ genreId: 1 })).toEqual([{ genreId: 1 }, {}])
    expect(relaxCarouselCriteria({})).toEqual([{}])
  })
})

describe('toCarouselTheme', () => {
  it('resolves the genre name and keeps the years', () => {
    expect(
      toCarouselTheme({ genreId: 22, years: { from: 2013, to: 2019 } })
    ).toEqual({ genre: 'Romance', years: { from: 2013, to: 2019 } })
  })

  it('is empty for the plain popularity fallback', () => {
    expect(toCarouselTheme({})).toEqual({})
  })
})
