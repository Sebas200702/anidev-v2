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
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'
import { loadToolbar } from './loaders'
import { loadRowCard } from './loaders-cards'

const rowControls: readonly ShowcaseControl[] = [
  { name: 'row.title', label: 'Title', kind: 'text' },
  { name: 'row.subtitle', label: 'Second line', kind: 'text' },
  { name: 'row.meta', label: 'Facts', kind: 'text' },
  { name: 'row.imageUrl', label: 'Image URL', kind: 'text' },
  { name: 'row.href', label: 'Link', kind: 'text' },
]

const songControls: readonly ShowcaseControl[] = [
  { name: 'row.badge', label: 'Badge', kind: 'select', options: ['OP', 'ED'] },
  { name: 'row.audioUrl', label: 'Audio URL', kind: 'text' },
  { name: 'row.streams', label: 'Store links', kind: 'json' },
]

const card = (
  slug: string,
  title: string,
  summary: string,
  component: ShowcaseEntry['component'],
  row: object,
  load: ShowcaseEntry['load'],
  extra: readonly ShowcaseControl[],
  stageClass: string
): ShowcaseEntry => ({
  slug,
  title,
  owner: 'search',
  summary,
  component,
  fixture: { row },
  load,
  controls: [...rowControls, ...extra],
  presets: [{ label: 'no image', values: { 'row.imageUrl': '' } }],
  stageClass,
})

/** Result cards of the catalogs without their own detail card. */
export const searchRowShowcaseEntries: readonly ShowcaseEntry[] = [
  card(
    'search-book-card',
    'SearchBookCard',
    'Manga hit on a book cover: status, score, facts.',
    SearchBookCard,
    searchBookRowFixture,
    loadRowCard('manga'),
    [
      { name: 'row.status', label: 'Status', kind: 'text' },
      { name: 'row.score', label: 'Score', kind: 'text' },
    ],
    'max-w-48'
  ),
  card(
    'search-song-card',
    'SearchSongCard',
    'Song list row: cover play stamp, waveform progress, joined store bar.',
    SearchSongCard,
    searchSongRowFixture,
    loadRowCard('music'),
    songControls,
    'max-w-2xl'
  ),
  card(
    'search-song-tile',
    'SearchSongTile',
    'Song tile: title over the cover, outlined shelf rank, play, equalizer and ⋮ store menu.',
    SearchSongTile,
    searchSongRowFixture,
    loadRowCard('music'),
    [...songControls, { name: 'rank', label: 'Shelf rank', kind: 'number' }],
    'max-w-60'
  ),
  card(
    'search-person-card',
    'SearchPersonCard',
    'Artist or staff hit as a round portrait with its tag.',
    SearchPersonCard,
    searchPersonRowFixture,
    loadRowCard('staff'),
    [{ name: 'row.tag', label: 'Tag', kind: 'text' }],
    'max-w-40'
  ),
  card(
    'search-list-row',
    'SearchListRow',
    'Studio or magazine row: monogram, tag, facts, link.',
    SearchListRow,
    searchCompanyRowFixture,
    loadRowCard('studios'),
    [
      { name: 'row.tag', label: 'Tag', kind: 'text' },
      { name: 'row.score', label: 'Score', kind: 'text' },
    ],
    'max-w-2xl'
  ),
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
    ],
    stageClass: 'max-w-4xl',
  },
]
