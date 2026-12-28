/**
 * Sample payload of the anime landing.
 *
 * @module domains/anime/fixtures/anime-landing
 */
import type { AnimeLanding } from '@anime/types'

export const animeLandingFixture: AnimeLanding = {
  airing: [
    {
      malId: 1,
      title: 'Cowboy Bebop',
      type: 'TV',
      score: 8.75,
      day: 5,
      time: '23:00',
      imageUrl: '/media/anime/1/poster/small?source=myanimelist',
    },
  ],
  genres: [{ name: 'Action', count: 5104, artUrl: '/media/anime/1/banner' }],
  formats: [{ name: 'TV', count: 8923 }],
  studios: [{ malId: 14, name: 'Sunrise', logoUrl: '/media/studio/14/logo' }],
  recent: [
    {
      malId: 1,
      title: 'Cowboy Bebop',
      number: 5,
      episodeTitle: 'Ballad of Fallen Angels',
      at: Date.UTC(2026, 11, 26, 14),
      imageUrl: '/media/episode/46/thumbnail',
    },
  ],
}

/** Far in the future, so the rows never count as aired. */
export const airingNextFixture = {
  now: Date.UTC(2099, 0, 2, 3),
  slots: animeLandingFixture.airing.map((slot) => ({
    ...slot,
    at: Date.UTC(2099, 0, 2, 14),
  })),
}

/** Aired seven hours before `now`. */
export const recentEpisodesFixture = {
  episodes: animeLandingFixture.recent,
  now: Date.UTC(2026, 11, 26, 21),
}
