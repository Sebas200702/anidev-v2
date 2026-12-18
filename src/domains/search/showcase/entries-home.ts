/**
 * Showcase entry of the home category shelf.
 *
 * @module domains/search/showcase/entries-home
 */
import { animeCardFixture } from '@anime/fixtures'
import { HomeDossier } from '@search/components/home-dossier'
import { HomeSearchCta } from '@search/components/home-search-cta'
import { HomeShelf } from '@search/components/home-shelf'
import {
  homeShelfMangaItemsFixture,
  homeShelfMusicItemsFixture,
} from '@search/fixtures'
import { homeShelvesService } from '@search/services/home-shelves'
import { homeTrendingService } from '@search/services/home-trending'
import { pickHomePosterWall } from '@search/utils/home-poster-wall'
import type { ShowcaseEntry } from '@components/showcase'
import { getHomeShelfSlotKey } from '@utils/home-sections'

/** A live shelf (a new draw per load). */
const loadShelf = async () => {
  const [shelf] = await homeShelvesService.getShelves()
  return shelf ? { shelf, index: 0 } : undefined
}

/** The live dossier (catalog statistics, cached for a day). */
const loadDossier = async () => {
  const entries = await homeTrendingService.getDossier()
  return entries.length ? { entries, headingId: 'showcase-dossier' } : undefined
}

/** The search CTA over a live shelf draw's posters. */
const loadSearchCta = async () => {
  const shelves = await homeShelvesService.getShelves()
  const sections = shelves.map((shelf) => ({
    group: 'shelf' as const,
    key: getHomeShelfSlotKey(shelf.slot),
    shelf,
  }))
  return {
    headingId: 'showcase-search-cta',
    posters: pickHomePosterWall(sections, 8),
  }
}

/** The home rails, the trending dossier and the search CTA. */
export const searchHomeShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'home-shelf',
    title: 'HomeShelf',
    owner: 'search',
    summary:
      'Home category rail: kanji heading, era chip, prev/next, View all and a whole number of real cards per page.',
    component: HomeShelf,
    fixture: {
      index: 0,
      shelf: {
        group: 'shelf',
        kind: 'anime',
        title: 'Popular Romance anime',
        kanji: '恋愛',
        detail: '2013–2019',
        viewAllHref: '/search/anime/genre-romance/sort-popularity',
        items: Array.from({ length: 8 }, () => animeCardFixture),
      },
    },
    load: loadShelf,
    controls: [
      { name: 'shelf.title', label: 'Title', kind: 'text' },
      { name: 'shelf.kanji', label: 'Kanji', kind: 'text' },
      { name: 'shelf.detail', label: 'Era chip', kind: 'text' },
      { name: 'shelf.viewAllHref', label: 'View all link', kind: 'text' },
      {
        name: 'shelf.kind',
        label: 'Catalog',
        kind: 'select',
        options: ['anime', 'manga', 'music'],
      },
      { name: 'shelf.items', label: 'Cards (JSON)', kind: 'json' },
    ],
    presets: [
      { label: 'no era', values: { 'shelf.detail': '' } },
      {
        label: 'manga shelf',
        values: {
          'shelf.kind': 'manga',
          'shelf.items': JSON.stringify(homeShelfMangaItemsFixture),
        },
      },
      {
        label: 'music shelf',
        values: {
          'shelf.kind': 'music',
          'shelf.items': JSON.stringify(homeShelfMusicItemsFixture),
        },
      },
    ],
  },
  {
    slug: 'home-dossier',
    title: 'HomeDossier',
    owner: 'search',
    summary:
      'Trending now: the #1 of eight catalogs, each with its animated illustration over a blurred backdrop, spec icons and a switcher.',
    component: HomeDossier,
    fixture: {
      headingId: 'showcase-dossier',
      entries: [
        {
          kind: 'anime',
          title: 'One Piece',
          href: '/anime/21/one-piece',
          workUrls: [],
          synopsis: 'Monkey D. Luffy sets off to find the One Piece.',
          metric: { label: 'Members', value: '2.8M' },
          fields: [
            { key: 'Type', value: 'TV' },
            { key: 'Score', value: '8.72', isScore: true },
          ],
        },
      ],
    },
    load: loadDossier,
    controls: [{ name: 'entries', label: 'Entries (JSON)', kind: 'json' }],
  },
  {
    slug: 'home-search-cta',
    title: 'HomeSearchCta',
    owner: 'search',
    summary:
      'Home closer: a prompt that opens quick search, quick filter chips, browse links and a wall of posters from the shelves (placeholders when empty).',
    component: HomeSearchCta,
    fixture: { headingId: 'showcase-search-cta', posters: [] },
    load: loadSearchCta,
    controls: [{ name: 'posters', label: 'Posters (JSON)', kind: 'json' }],
    presets: [{ label: 'no posters', values: { posters: '[]' } }],
  },
]
