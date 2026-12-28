/**
 * Showcase entries of the manga landing sections.
 *
 * @module domains/manga/showcase/entries-landing
 */
import {
  Adaptations,
  ByReader,
  ByType,
  FinishedShelf,
  Magazines,
  MangaLandingHero,
  ReadNow,
  TodayShelf,
  TopManga,
} from '@manga/components/manga-landing'
import { MangaCta } from '@manga/components/manga-cta'
import {
  mangaLandingFixture as landing,
  todayChaptersFixture,
} from '@manga/fixtures/manga-landing'
import type { ShowcaseEntry } from '@components/showcase'

const linked = (groups: typeof landing.types) =>
  groups.map((group) => ({ ...group, href: '/search/manga' }))

export const mangaLandingEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-landing-hero',
    title: 'MangaLandingHero',
    owner: 'manga',
    summary: 'Featured work of /manga over a shelf of covers.',
    component: MangaLandingHero,
    fixture: {
      total: 74000,
      featured: landing.top[0],
      author: landing.author,
      covers: [],
      searchHref: '/search/manga',
    },
    controls: [{ name: 'total', label: 'Total', kind: 'number' }],
  },
  {
    slug: 'manga-today-shelf',
    title: 'TodayShelf',
    owner: 'manga',
    summary: 'Chapters published today, as cover tiles.',
    component: TodayShelf,
    fixture: {
      chapters: todayChaptersFixture,
      now: Date.UTC(2026, 11, 27, 12),
    },
    controls: [{ name: 'chapters', label: 'Chapters', kind: 'json' }],
  },
  {
    slug: 'manga-read-now',
    title: 'ReadNow',
    owner: 'manga',
    summary: 'Works with chapters to open.',
    component: ReadNow,
    fixture: { items: landing.readable, allHref: '/search/manga' },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
  },
  {
    slug: 'manga-by-reader',
    title: 'ByReader',
    owner: 'manga',
    summary: 'Demographic groups.',
    component: ByReader,
    fixture: { groups: linked(landing.demographics) },
    controls: [{ name: 'groups', label: 'Groups', kind: 'json' }],
  },
  {
    slug: 'manga-by-type',
    title: 'ByType',
    owner: 'manga',
    summary: 'Format groups.',
    component: ByType,
    fixture: { groups: linked(landing.types) },
    controls: [{ name: 'groups', label: 'Groups', kind: 'json' }],
  },
  {
    slug: 'manga-finished-shelf',
    title: 'FinishedShelf',
    owner: 'manga',
    summary: 'Finished works.',
    component: FinishedShelf,
    fixture: { items: landing.finished, viewAllHref: '/search/manga' },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
  },
  {
    slug: 'manga-top-rated',
    title: 'TopManga',
    owner: 'manga',
    summary: 'Best rated at full width, its shelf and the ranking.',
    component: TopManga,
    fixture: { items: landing.top, viewAllHref: '/search/manga' },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
  },
  {
    slug: 'manga-adaptations',
    title: 'Adaptations',
    owner: 'manga',
    summary: 'A manga next to its anime.',
    component: Adaptations,
    fixture: { pairs: landing.pairs },
    controls: [{ name: 'pairs', label: 'Pairs', kind: 'json' }],
  },
  {
    slug: 'manga-magazines',
    title: 'Magazines',
    owner: 'manga',
    summary: 'Magazines with their title count.',
    component: Magazines,
    fixture: { items: landing.magazines, allHref: '/search/magazines' },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
  },
  {
    slug: 'manga-cta',
    title: 'MangaCta',
    owner: 'manga',
    summary: 'Closing CTA of /manga: pull a volume from the shelf.',
    component: MangaCta,
    fixture: { items: landing.shelf },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
    presets: [{ label: 'empty shelf', values: { items: '[]' } }],
  },
]
