import { describe, expect, it } from 'vitest'
import {
  parseSeasonFilters,
  selectSeason,
  SEASON_PAGE_SIZE,
} from '@anime/utils/calendar-season'
import type { CalendarSeasonAnime } from '@anime/types'

const item = (
  malId: number,
  extra: Partial<CalendarSeasonAnime> = {}
): CalendarSeasonAnime => ({
  malId,
  title: `Anime ${malId}`,
  type: 'TV',
  score: 7,
  members: 100 - malId,
  studio: null,
  genres: ['Action'],
  posterUrl: '/p',
  artUrl: '/a',
  airedFrom: '2026-10-05',
  precision: 'day',
  day: 6,
  minutes: 83,
  synopsis: null,
  ...extra,
})

const params = (query: string) => parseSeasonFilters(new URLSearchParams(query))

describe('parseSeasonFilters', () => {
  it('defaults to popularity and every format but music', () => {
    expect(params('')).toEqual({
      format: null,
      genre: null,
      weekday: null,
      sort: 'popularity',
      offset: 540,
      page: 1,
    })
  })

  it('ignores values it does not know', () => {
    expect(params('sort=x&weekday=9&page=-2&tz=9999&format=Zine')).toEqual(
      params('')
    )
  })
})

describe('selectSeason', () => {
  it('hides music videos unless asked, and sorts by popularity', () => {
    const items = [item(2), item(1), item(3, { type: 'Music' })]
    expect(selectSeason(items, params('')).lead?.malId).toBe(1)
    expect(selectSeason(items, params('')).total).toBe(2)
    expect(selectSeason(items, params('format=Music')).total).toBe(1)
  })

  it('sorts by premiere date with undated last, and by score', () => {
    const items = [
      item(1, { airedFrom: null, score: 6 }),
      item(2, { airedFrom: '2026-10-09', score: 9 }),
      item(3, { airedFrom: '2026-10-02', score: null }),
    ]
    const ids = (query: string) => {
      const { lead, shown } = selectSeason(items, params(query))
      return [lead, ...shown].map((a) => a?.malId)
    }
    expect(ids('sort=date')).toEqual([1, 3, 2])
    expect(ids('sort=score')).toEqual([1, 2, 3])
  })

  it('filters by genre and by the viewer weekday', () => {
    // Saturday 01:23 JST is Friday in UTC-5
    const items = [item(1), item(2, { genres: ['Drama'], day: null })]
    expect(selectSeason(items, params('genre=Drama')).total).toBe(1)
    expect(selectSeason(items, params('weekday=5&tz=-300')).total).toBe(1)
    expect(selectSeason(items, params('weekday=6&tz=-300')).total).toBe(0)
    expect(selectSeason(items, params('weekday=6')).total).toBe(1)
  })

  it('leads with the most followed and pages the rest', () => {
    const items = Array.from({ length: 70 }, (_, i) => item(i + 1))
    const first = selectSeason(items, params(''))
    expect(first.shown).toHaveLength(SEASON_PAGE_SIZE)
    expect(first.count).toBe(31)
    expect(first.total).toBe(70)
    expect(first.hasMore).toBe(true)
    const last = selectSeason(items, params('page=3'))
    expect(last.pageItems).toHaveLength(9)
    expect(last.count).toBe(70)
    expect(last.hasMore).toBe(false)
  })
})
