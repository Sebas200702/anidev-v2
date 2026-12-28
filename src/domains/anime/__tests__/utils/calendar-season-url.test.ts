import { describe, expect, it } from 'vitest'
import {
  parseSeasonPage,
  seasonHref,
  seasonYears,
} from '@anime/utils/calendar-url'

const now = Date.parse('2026-12-25T13:00:00Z')
const parse = (query: string) =>
  parseSeasonPage(new URLSearchParams(query), now)

describe('parseSeasonPage', () => {
  it('opens the season on air', () => {
    expect(parse('')).toMatchObject({
      season: 'fall',
      year: 2026,
      current: { season: 'fall', year: 2026 },
    })
  })

  it('reads a season and a year, with the filters', () => {
    expect(parse('season=winter&year=2025&sort=score')).toMatchObject({
      season: 'winter',
      year: 2025,
      filters: { sort: 'score', page: 1 },
    })
  })

  it('falls back on unknown seasons and years', () => {
    expect(parse('season=monsoon&year=3000')).toMatchObject({
      season: 'fall',
      year: 2026,
    })
  })
})

describe('seasonYears', () => {
  const years = seasonYears(2026)

  it('runs from next year down to 1960', () => {
    expect(years[0]).toBe(2027)
    expect(years.at(-1)).toBe(1960)
    expect(years).toHaveLength(68)
  })

  it('lists only years the page reads back', () => {
    for (const year of years) expect(parse(`year=${year}`).year).toBe(year)
  })

  it('leaves out the years just past both ends', () => {
    expect(parse('year=1959').year).toBe(2026)
    expect(parse('year=2028').year).toBe(2026)
  })
})

describe('seasonHref', () => {
  const state = parse('season=fall&year=2026&weekday=5&tz=-300&genre=Drama')

  it('keeps the filters and drops the defaults', () => {
    expect(seasonHref(state)).toBe(
      '/calendar?view=season&year=2026&season=fall&genre=Drama&weekday=5&tz=-300'
    )
    expect(seasonHref(state, { genre: null, weekday: null, page: 2 })).toBe(
      '/calendar?view=season&year=2026&season=fall&page=2'
    )
  })

  it('can point at the partial', () => {
    expect(
      seasonHref(parse(''), { page: 2 }, '/partials/calendar/season')
    ).toBe('/partials/calendar/season?view=season&year=2026&season=fall&page=2')
  })
})
