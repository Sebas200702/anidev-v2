/**
 * Showcase entry of the home category shelf.
 *
 * @module domains/search/showcase/entries-home
 */
import { animeCardFixture } from '@anime/fixtures'
import HomeColumn from '@search/components/home-bands/home-column.astro'
import { HomeDossier } from '@search/components/home-dossier'
import {
  HomeSearchCta,
  pickHomeSearchPick,
} from '@search/components/home-search-cta'
import { HomeShelf } from '@search/components/home-shelf'
import {
  homeShelfMangaItemsFixture,
  homeShelfMusicItemsFixture,
} from '@search/fixtures'
import { homeSectionsService } from '@search/services/home-sections'
import { homeShelvesService } from '@search/services/home-shelves'
import { homeTrendingService } from '@search/services/home-trending'
import type { ShowcaseEntry } from '@components/showcase'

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

/** The sections of one live draw of the home. */
const loadColumn = async () => ({
  sections: await homeSectionsService.getSections(Promise.resolve([])),
})

/** The search CTA beside a title a live home draw features. */
const loadSearchCta = async () => {
  const sections = await homeSectionsService.getSections(Promise.resolve([]))
  return {
    headingId: 'showcase-search-cta',
    pick: pickHomeSearchPick(sections),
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
    slug: 'home-column',
    title: 'HomeColumn',
    owner: 'search',
    summary:
      'The home below the hero: shelves, Spotlight, Recommended, Discord and Trending now in their fixed order.',
    component: HomeColumn,
    fixture: { sections: [] },
    load: loadColumn,
    controls: [{ name: 'sections', label: 'Sections (JSON)', kind: 'json' }],
  },
  {
    slug: 'home-dossier',
    title: 'HomeDossier',
    owner: 'search',
    summary:
      'Trending now: the #1 of eight catalogs, one shown open over its art and the other seven as narrow slices that switch it.',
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
      'Home closing CTA: find by name or by screenshot, beside one featured anime.',
    component: HomeSearchCta,
    fixture: {
      headingId: 'showcase-search-cta',
      pick: {
        title: 'Kimi no Na wa.',
        meta: 'Movie · 2016',
        href: '/anime/32281/kimi-no-na-wa',
        bannerUrl: '/media/anime/32281/banner',
        posterUrl: '/media/anime/32281/poster/large?source=myanimelist',
      },
    },
    load: loadSearchCta,
    controls: [{ name: 'pick', label: 'Featured (JSON)', kind: 'json' }],
    presets: [{ label: 'no featured title', values: { pick: 'null' } }],
  },
]
