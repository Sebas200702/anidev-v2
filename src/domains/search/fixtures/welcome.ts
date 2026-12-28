/**
 * Sample data of the product landing, for tests and the showcase.
 *
 * @module domains/search/fixtures/welcome
 */
import { musicLandingFixture } from '@music/fixtures/music-landing'
import { newsCardFixture } from '@news/fixtures'
import type { WelcomePage, WelcomePool, WelcomeWork } from '@search/types'

const work = (
  malId: number,
  title: string,
  volumes: number | null
): WelcomeWork => ({
  anime: {
    malId,
    title,
    href: `/anime/${malId}/sample`,
    year: 2019,
    episodes: 26,
    bannerUrl: `/media/anime/${malId}/banner`,
    posterUrl: `/media/anime/${malId}/poster/large`,
  },
  manga: {
    title,
    href: `/manga/${malId}/sample`,
    volumes,
    year: 2016,
    coverUrl: `/media/manga/${malId}/cover/large`,
  },
  songs: [
    {
      title: 'again',
      artist: 'YUI',
      coverUrl: '/media/music/1/cover',
      href: '/music/1/again',
    },
  ],
})

export const welcomePoolFixture: WelcomePool = {
  works: [
    work(38000, 'Kimetsu no Yaiba', 23),
    work(5114, 'Fullmetal Alchemist: Brotherhood', 27),
    work(57334, 'Dandadan', null),
    work(52991, 'Sousou no Frieren', 14),
  ],
  posters: [1, 5, 6, 20, 30].map((malId) => ({
    title: `Anime ${malId}`,
    href: `/anime/${malId}/sample`,
    posterUrl: `/media/anime/${malId}/poster/large`,
  })),
}

export const welcomePageFixture: WelcomePage = {
  ...welcomePoolFixture,
  songs: musicLandingFixture.openings,
  week: [
    {
      date: '2026-12-28',
      label: 'Mon',
      day: 28,
      isToday: true,
      slots: [
        {
          title: 'Sousou no Frieren',
          href: '/anime/52991/sample',
          posterUrl: '/media/anime/52991/poster/large',
          time: '23:00',
          at: Date.parse('2026-12-28T23:00:00+09:00'),
        },
      ],
    },
  ],
  news: [{ card: newsCardFixture, subject: null }],
}
