/**
 * Sample payloads of `/calendar`.
 *
 * @module domains/anime/fixtures/calendar
 */
import type {
  CalendarEpisode,
  CalendarSeasonAnime,
  CalendarSeasonCounts,
} from '@anime/types'

const art = {
  posterUrl: '/media/anime/1/poster/large?source=myanimelist',
  artUrl: '/media/anime/1/banner',
}

export const calendarWeekFixture: CalendarEpisode[] = [
  {
    malId: 1,
    title: 'Cowboy Bebop',
    score: 8.75,
    studio: 'Sunrise',
    genres: ['Action', 'Sci-Fi'],
    date: '2026-12-25',
    minutes: 1380,
    episode: 12,
    episodes: 26,
    ...art,
  },
]

export const calendarSeasonFixture: CalendarSeasonAnime[] = [
  {
    malId: 1,
    title: 'Cowboy Bebop',
    type: 'TV',
    score: 8.75,
    members: 1000,
    studio: 'Sunrise',
    genres: ['Action', 'Sci-Fi'],
    airedFrom: '2026-10-02',
    precision: 'day',
    day: 5,
    minutes: 1380,
    synopsis: 'Bounty hunters drift through the solar system.',
    ...art,
  },
]

export const calendarCountsFixture: CalendarSeasonCounts = {
  winter: 175,
  spring: 174,
  summer: 180,
  fall: 163,
}
