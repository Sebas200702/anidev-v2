/**
 * Showcase entries of the anime landing sections.
 *
 * @module domains/anime/showcase/entries-landing
 */
import {
  AiringNext,
  AnimeDecades,
  AnimeGenres,
  AnimeLandingHero,
  AnimeStudios,
  RecentEpisodes,
  SeasonShelf,
  TopAnime,
} from '@anime/components/anime-landing'
import { AnimeCta } from '@anime/components/anime-cta'
import { animeCardFixture } from '@anime/fixtures'
import {
  airingNextFixture,
  animeLandingFixture as landing,
  recentEpisodesFixture,
} from '@anime/fixtures/anime-landing'
import type { ShowcaseEntry } from '@components/showcase'

const cards = [animeCardFixture]

export const animeLandingEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-landing-hero',
    title: 'AnimeLandingHero',
    owner: 'anime',
    summary: 'Season opener of /anime: poster fan, featured title and leaders.',
    component: AnimeLandingHero,
    fixture: {
      season: 'Fall',
      year: 2026,
      week: 13,
      totalWeeks: 13,
      seasonCount: 64,
      totalCount: 28000,
      feature: null,
      leaders: cards,
      searchHref: '/search/anime',
    },
    controls: [{ name: 'week', label: 'Week', kind: 'number' }],
  },
  {
    slug: 'anime-recent-episodes',
    title: 'RecentEpisodes',
    owner: 'anime',
    summary: 'Episodes of the last day, without progress.',
    component: RecentEpisodes,
    fixture: recentEpisodesFixture,
    controls: [{ name: 'episodes', label: 'Episodes', kind: 'json' }],
  },
  {
    slug: 'anime-airing-next',
    title: 'AiringNext',
    owner: 'anime',
    summary: "Next six episodes, in the viewer's time zone.",
    component: AiringNext,
    fixture: airingNextFixture,
    controls: [{ name: 'slots', label: 'Slots', kind: 'json' }],
  },
  {
    slug: 'anime-season-shelf',
    title: 'SeasonShelf',
    owner: 'anime',
    summary: 'Season tabs over a shelf of cards.',
    component: SeasonShelf,
    fixture: {
      tabs: [{ label: 'Fall 2026', href: '/search/anime', selected: true }],
      items: cards,
      viewAllHref: '/calendar?view=season&year=2026&season=fall',
    },
    controls: [{ name: 'tabs', label: 'Tabs', kind: 'json' }],
  },
  {
    slug: 'anime-top-rated',
    title: 'TopAnime',
    owner: 'anime',
    summary: 'Best rated, the first one featured.',
    component: TopAnime,
    fixture: { items: cards, lead: null, viewAllHref: '/search/anime' },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
  },
  {
    slug: 'anime-genres',
    title: 'AnimeGenres',
    owner: 'anime',
    summary: 'Genre art with counts and format buttons.',
    component: AnimeGenres,
    fixture: {
      genres: landing.genres.map((genre) => ({
        ...genre,
        href: '/search/anime',
      })),
      formats: landing.formats.map((format) => ({
        ...format,
        href: '/search/anime',
      })),
      allHref: '/search/anime',
    },
    controls: [{ name: 'genres', label: 'Genres', kind: 'json' }],
  },
  {
    slug: 'anime-studios',
    title: 'AnimeStudios',
    owner: 'anime',
    summary: 'Studio logos.',
    component: AnimeStudios,
    fixture: { studios: landing.studios, allHref: '/search/studios' },
    controls: [{ name: 'studios', label: 'Studios', kind: 'json' }],
  },
  {
    slug: 'anime-decades',
    title: 'AnimeDecades',
    owner: 'anime',
    summary: 'One title per decade.',
    component: AnimeDecades,
    fixture: {
      decades: [
        { label: '80s', href: '/search/anime', anime: animeCardFixture },
        { label: '90s', href: '/search/anime', anime: animeCardFixture },
      ],
    },
    controls: [{ name: 'decades', label: 'Decades', kind: 'json' }],
  },
  {
    slug: 'anime-cta',
    title: 'AnimeCta',
    owner: 'anime',
    summary: 'Closing CTA of /anime: turn over one of three cards.',
    component: AnimeCta,
    fixture: {
      items: [1, 2, 3, 4, 5, 6].map((malId) => ({
        ...animeCardFixture,
        malId,
      })),
      facts: [1, 2, 3, 4, 5, 6].map((malId) => ({
        malId,
        genres: ['Adventure', 'Drama'],
        synopsis: 'A short synopsis of the turned card, cut to two lines.',
      })),
    },
    controls: [{ name: 'items', label: 'Pool', kind: 'json' }],
    presets: [{ label: 'no pool', values: { items: '[]' } }],
  },
]
