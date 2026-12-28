/**
 * Showcase entries of the music landing sections.
 *
 * @module domains/music/showcase/entries-landing
 */
import {
  ByAnime,
  ByYear,
  LandingArtists,
  MusicLandingHero,
  SeasonThemes,
  Versus,
} from '@music/components/music-landing'
import { MusicCta } from '@music/components/music-cta'
import { musicLandingFixture as landing } from '@music/fixtures/music-landing'
import type { ShowcaseEntry } from '@components/showcase'

const searchHref = '/search/music'

const [opening] = landing.openings
const quizOpenings = [1, 2, 3, 4].flatMap((id) =>
  opening
    ? [{ ...opening, id, anime: { malId: id, title: `Anime ${id}` } }]
    : []
)

export const musicLandingEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'music-cta',
    title: 'MusicCta',
    owner: 'music',
    summary: 'Closing quiz of /music: a 30 second clip, four anime.',
    component: MusicCta,
    fixture: { openings: quizOpenings },
    controls: [{ name: 'openings', label: 'Openings', kind: 'json' }],
  },
  {
    slug: 'music-landing-hero',
    title: 'MusicLandingHero',
    owner: 'music',
    summary: 'Featured opening of /music: sleeve and record.',
    component: MusicLandingHero,
    fixture: { song: landing.openings[0], total: 13676, searchHref },
    controls: [{ name: 'total', label: 'Total', kind: 'number' }],
  },
  {
    slug: 'music-versus',
    title: 'Versus',
    owner: 'music',
    summary: 'Openings next to endings.',
    component: Versus,
    fixture: {
      openings: landing.openings,
      endings: landing.endings,
      viewAllHref: searchHref,
    },
    controls: [{ name: 'openings', label: 'Openings', kind: 'json' }],
  },
  {
    slug: 'music-season-themes',
    title: 'SeasonThemes',
    owner: 'music',
    summary: 'Themes of the season on air.',
    component: SeasonThemes,
    fixture: {
      songs: landing.season,
      label: 'Fall 2026',
      viewAllHref: searchHref,
    },
    controls: [{ name: 'label', label: 'Label', kind: 'text' }],
  },
  {
    slug: 'music-landing-artists',
    title: 'LandingArtists',
    owner: 'music',
    summary: 'Artists with their top song.',
    component: LandingArtists,
    fixture: {
      artists: [
        {
          id: 1,
          name: 'YUI',
          malId: null,
          songs: 12,
          anime: 4,
          imageUrl: null,
        },
      ],
      allHref: '/search/artists',
    },
    controls: [{ name: 'artists', label: 'Artists', kind: 'json' }],
  },
  {
    slug: 'music-by-anime',
    title: 'ByAnime',
    owner: 'music',
    summary: 'Themes of an anime.',
    component: ByAnime,
    fixture: { sets: landing.anime },
    controls: [{ name: 'sets', label: 'Sets', kind: 'json' }],
  },
  {
    slug: 'music-by-year',
    title: 'ByYear',
    owner: 'music',
    summary: 'A crate of sleeves, one per year.',
    component: ByYear,
    fixture: {
      years: landing.years.map((year) => ({ ...year, href: searchHref })),
    },
    controls: [{ name: 'years', label: 'Years', kind: 'json' }],
  },
]
