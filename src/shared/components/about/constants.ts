/**
 * Static content of the About page.
 *
 * @module shared/components/about/constants
 */
import {
  IconCode,
  IconEyeOff,
  IconGiftOff,
  IconUserOff,
} from '@tabler/icons-react'
import type { AboutCreator, AboutPrinciple, AboutSource } from './types'

/** Public repository and its issue tracker. */
export {
  ISSUES_URL as ABOUT_ISSUES_URL,
  REPO_URL as ABOUT_REPO_URL,
} from '@shared/content/constants'

/** Where the data comes from (each one is used by the code). */
export const ABOUT_SOURCES: readonly AboutSource[] = [
  {
    name: 'MyAnimeList',
    href: 'https://myanimelist.net',
    provides: 'Anime and manga records, scores, rankings and characters.',
  },
  {
    name: 'AniList',
    href: 'https://anilist.co',
    provides: 'Extra metadata, artwork and imported public lists.',
  },
  {
    name: 'TheTVDB',
    href: 'https://thetvdb.com',
    provides: 'Backgrounds and series artwork.',
  },
  {
    name: 'TMDB',
    href: 'https://www.themoviedb.org',
    provides: 'Backgrounds and series artwork.',
    notice:
      'This product uses the TMDB API but is not endorsed or certified by TMDB.',
  },
  {
    name: 'fanart.tv',
    href: 'https://fanart.tv',
    provides: 'Clear logos and HD artwork.',
  },
  {
    name: 'AnimeThemes',
    href: 'https://animethemes.moe',
    provides: 'Opening and ending theme media.',
  },
  {
    name: 'Wikimedia Commons',
    href: 'https://commons.wikimedia.org',
    provides: 'Magazine logos.',
  },
]

/** The promises the privacy page already makes. */
export const ABOUT_PRINCIPLES: readonly AboutPrinciple[] = [
  {
    title: 'No ads',
    text: 'Nothing is sold or sponsored. The catalog is the product.',
    icon: IconGiftOff,
  },
  {
    title: 'No data selling',
    text: 'We never sell or share what you do on the site.',
    icon: IconEyeOff,
  },
  {
    title: 'Open source',
    text: 'The whole project is public. Read it, fork it, fix it.',
    icon: IconCode,
  },
  {
    title: 'No account needed',
    text: 'Browse, search and watch without signing up.',
    icon: IconUserOff,
  },
]

/** The two people behind AniDev. */
export const ABOUT_CREATORS: readonly AboutCreator[] = [
  {
    name: 'Santy',
    handle: 'S-kun-2007',
    role: 'Co-creator and developer',
    initials: 'S',
  },
  {
    name: 'Sebas',
    handle: 'Sebas200702',
    role: 'Co-creator and developer',
    initials: 'SB',
  },
]
