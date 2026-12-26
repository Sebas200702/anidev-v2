/**
 * Showcase entries for the per-catalog result cards and the toolbar.
 *
 * @module domains/search/showcase/entries-rows
 * @remarks
 * Every card takes one `row` (a quick-search row), so the controls are dot
 * paths into it. Each card's `load` reads its catalog's browse page (`?id=`
 * picks a hit on it); the toolbar's reads the fixture's filtered search. The
 * fixture is the fallback.
 *
 * @see {@link module:pages/showcase}
 */
import SearchBookCard from '@search/components/search-book-card/search-book-card.astro'
import SearchListRow from '@search/components/search-list-row/search-list-row.astro'
import SearchPersonCard from '@search/components/search-person-card/search-person-card.astro'
import SearchSongCard from '@search/components/search-song-card/search-song-card.astro'
import SearchSongTile from '@search/components/search-song-tile/search-song-tile.astro'
import SearchToolbar from '@search/components/search-toolbar/search-toolbar.astro'
import { SEARCH_PAGE_SIZE } from '@search/constants'
import {
  searchBookRowFixture,
  searchCompanyRowFixture,
  searchPersonRowFixture,
  searchSongRowFixture,
  searchStateFixture,
} from '@search/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadToolbar } from './loaders'
import { loadRowCard } from './loaders-cards'

import { card, songControls } from './entries-rows-shared'

/** Result cards of the catalogs without their own detail card. */
export const searchRowShowcaseEntries: readonly ShowcaseEntry[] = [
  card({
    slug: 'search-book-card',
    title: 'SearchBookCard',
    summary: 'Manga hit on a book cover: status, score, facts.',
    component: SearchBookCard,
    row: searchBookRowFixture,
    load: loadRowCard('manga'),
    extra: [
      { name: 'row.status', label: 'Status', kind: 'text' },
      { name: 'row.score', label: 'Score', kind: 'text' },
    ],
    stageClass: 'max-w-48',
  }),
  card({
    slug: 'search-song-card',
    title: 'SearchSongCard',
    summary:
      'Song list row: record cover, anime column, waveform progress and ⋮ store menu.',
    component: SearchSongCard,
    row: searchSongRowFixture,
    load: loadRowCard('music'),
    extra: [
      ...songControls,
      { name: 'under', label: 'Phone line', kind: 'text' },
    ],
    stageClass: 'max-w-2xl',
  }),
  card({
    slug: 'search-song-tile',
    title: 'SearchSongTile',
    summary:
      'Song tile: title over the cover, outlined shelf rank, play, equalizer and ⋮ store menu.',
    component: SearchSongTile,
    row: searchSongRowFixture,
    load: loadRowCard('music'),
    extra: [
      ...songControls,
      { name: 'rank', label: 'Shelf rank', kind: 'number' },
      { name: 'isCovered', label: 'Covered on phones', kind: 'boolean' },
      { name: 'hasPhoneAnime', label: 'Anime on phones', kind: 'boolean' },
      { name: 'isRankOutlined', label: 'Outlined rank', kind: 'boolean' },
    ],
    stageClass: 'max-w-60',
  }),
  card({
    slug: 'search-person-card',
    title: 'SearchPersonCard',
    summary: 'Artist or staff hit as a portrait card with its kind.',
    component: SearchPersonCard,
    row: searchPersonRowFixture,
    load: loadRowCard('staff'),
    extra: [{ name: 'row.tag', label: 'Tag', kind: 'text' }],
    stageClass: 'max-w-40',
  }),
  card({
    slug: 'search-list-row',
    title: 'SearchListRow',
    summary: 'Studio or magazine row: monogram, tag, facts, link.',
    component: SearchListRow,
    row: searchCompanyRowFixture,
    load: loadRowCard('studios'),
    extra: [
      { name: 'row.tag', label: 'Tag', kind: 'text' },
      { name: 'row.score', label: 'Score', kind: 'text' },
    ],
    stageClass: 'max-w-2xl',
  }),
  {
    slug: 'search-toolbar',
    title: 'SearchToolbar',
    owner: 'search',
    summary: 'Results count and range, sort menu of links, grid/list switch.',
    component: SearchToolbar,
    fixture: {
      state: searchStateFixture,
      total: 240,
      pageSize: SEARCH_PAGE_SIZE,
      canToggleView: true,
    },
    load: loadToolbar,
    controls: [
      { name: 'total', label: 'Total', kind: 'number' },
      { name: 'state.page', label: 'Page', kind: 'number' },
      { name: 'canToggleView', label: 'View switch', kind: 'boolean' },
      {
        name: 'defaultView',
        label: 'Default view',
        kind: 'select',
        options: ['grid', 'list'],
      },
    ],
    stageClass: 'max-w-4xl',
  },
]
