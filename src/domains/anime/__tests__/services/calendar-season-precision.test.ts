import { describe, expect, it } from 'vitest'
import type { CalendarAnimeRow } from '@anime/repositories/calendar'
import { toSeasonAnime } from '@anime/services/calendar/helpers'

const row: CalendarAnimeRow = {
  malId: 1,
  title: 'Anime',
  type: 'TV',
  status: 'Not yet aired',
  score: null,
  members: null,
  episodes: null,
  broadcastDay: null,
  broadcastTime: null,
  airedFrom: '2027-01-01',
  airedTo: null,
  studio: null,
  genres: null,
  hasBanner: false,
  synopsis: null,
}

describe('toSeasonAnime precision', () => {
  it('marks a title known by year only', () => {
    expect(toSeasonAnime(row).precision).toBe('year')
  })

  it('reads the broadcast day of a movie, which shows no slot', () => {
    const movie = toSeasonAnime({
      ...row,
      type: 'Movie',
      broadcastDay: 'Fridays',
    })
    expect(movie).toMatchObject({ precision: 'day', day: null })
  })
})
