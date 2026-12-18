/**
 * Every preference of AniDev, in the order the page shows them.
 *
 * @module domains/settings/catalog
 * @remarks
 * Only for the server: the page carries what the browser needs in its markup.
 */
import {
  IconBook,
  IconCompass,
  IconDeviceTv,
  IconLanguage,
  IconMusic,
  IconPalette,
  IconPlayerPlay,
  IconShieldLock,
  IconUserCircle,
} from '@tabler/icons-react'
import { episodesPage, picturePage } from './pages/anime'
import { controlsPage, shortcutsPage } from './pages/controls'
import { discoverPage } from './pages/discover'
import { hiddenPage } from './pages/hidden'
import { homePage } from './pages/home'
import { languagePage } from './pages/language'
import { listsPage } from './pages/lists'
import { lyricsPage } from './pages/lyrics'
import { lightPage, pagesPage } from './pages/manga'
import { miniPage } from './pages/mini'
import { queuePage } from './pages/player'
import { savingPage } from './pages/saving'
import {
  dataPage,
  displayPage,
  privacyPage,
  profilePage,
  securityPage,
  themePage,
} from './pages/site'
import { soundPage } from './pages/sound'
import { spoilersPage } from './pages/spoilers'
import { subtitlesPage } from './pages/subtitles'
import type { SettingsCategory, SettingsPage } from './types'

export type * from './types'

export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = [
  { title: 'You', icon: IconUserCircle, pages: [profilePage, listsPage] },
  { title: 'Appearance', icon: IconPalette, pages: [themePage, displayPage] },
  { title: 'Language', icon: IconLanguage, pages: [languagePage] },
  {
    title: 'Discover',
    icon: IconCompass,
    pages: [homePage, discoverPage, spoilersPage, hiddenPage],
  },
  {
    title: 'Player',
    icon: IconPlayerPlay,
    pages: [
      queuePage,
      miniPage,
      controlsPage,
      soundPage,
      shortcutsPage,
      savingPage,
    ],
  },
  {
    title: 'Anime',
    icon: IconDeviceTv,
    pages: [episodesPage, picturePage, subtitlesPage],
  },
  { title: 'Music', icon: IconMusic, pages: [lyricsPage] },
  { title: 'Manga', icon: IconBook, pages: [pagesPage, lightPage] },
  {
    title: 'Account',
    icon: IconShieldLock,
    pages: [securityPage, privacyPage, dataPage],
  },
]

export const getSettingsHref = (slug: string) => `/preferences/${slug}`

/** The page of a slug with its category, or `undefined`. */
export const findSettingsPage = (
  slug: string | undefined
): { category: SettingsCategory; page: SettingsPage } | undefined => {
  for (const category of SETTINGS_CATEGORIES) {
    const page = category.pages.find((item) => item.slug === slug)
    if (page) return { category, page }
  }
}
