/**
 * Showcase entries for the search domain's components.
 *
 * @module domains/search/showcase/entries
 * @remarks
 * Fixture-only: the components are pure views of a URL state, so there is no
 * record to load. Control names are dot paths into the single `state` prop.
 *
 * @see {@link module:pages/showcase}
 */
import SearchBar from '@search/components/search-bar/search-bar.astro'
import SearchChips from '@search/components/search-chips/search-chips.astro'
import SearchFilters from '@search/components/search-filters/search-filters.astro'
import SearchPagination from '@search/components/search-pagination/search-pagination.astro'
import SearchResults from '@search/components/search-results/search-results.astro'
import SearchTabs from '@search/components/search-tabs/search-tabs.astro'
import {
  searchAnimeFixture,
  searchChipLabelsFixture,
  searchGenresFixture,
  searchRowsFixture,
  searchStateFixture,
} from '@search/fixtures'
import {
  CATALOG_SEARCH_TYPES,
  SEARCH_PAGE_TYPES,
  SEARCH_SEASONS,
} from '@search/constants'
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'
import { z } from 'zod'

const stringList = z.array(z.string())
const state = { state: searchStateFixture }

const stateControls: readonly ShowcaseControl[] = [
  { name: 'state.q', label: 'Keyword', kind: 'text' },
  {
    name: 'state.type',
    label: 'Catalog',
    kind: 'select',
    options: SEARCH_PAGE_TYPES,
  },
  { name: 'state.page', label: 'Page', kind: 'number' },
]

const facetControls: readonly ShowcaseControl[] = [
  {
    name: 'state.genre',
    label: 'Genre slugs (JSON)',
    kind: 'json',
    schema: stringList,
  },
  {
    name: 'state.status',
    label: 'Status slugs (JSON)',
    kind: 'json',
    schema: stringList,
  },
  { name: 'state.scoreMin', label: 'Min score', kind: 'number' },
  { name: 'state.year', label: 'Year', kind: 'number' },
  {
    name: 'state.season',
    label: 'Season',
    kind: 'select',
    options: SEARCH_SEASONS,
  },
]

/** Every search component, in page order. */
export const searchShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-bar',
    title: 'SearchBar',
    owner: 'search',
    summary: 'GET form to /search; the route redirects to the composed URL.',
    component: SearchBar,
    fixture: { formId: 'showcase-search', type: 'anime', q: 'samurai' },
    controls: [
      { name: 'q', label: 'Keyword', kind: 'text' },
      {
        name: 'type',
        label: 'Catalog',
        kind: 'select',
        options: CATALOG_SEARCH_TYPES,
      },
    ],
    presets: [{ label: 'empty', values: { q: '' } }],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'search-tabs',
    title: 'SearchTabs',
    owner: 'search',
    summary: 'One real link per catalog; switching keeps the keyword.',
    component: SearchTabs,
    fixture: { ...state },
    controls: stateControls,
    presets: CATALOG_SEARCH_TYPES.map((type) => ({
      label: type,
      values: { 'state.type': type },
    })),
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'search-filters',
    title: 'SearchFilters',
    owner: 'search',
    summary:
      'Per-catalog filter panel (switch Catalog); a bottom sheet on phones.',
    component: SearchFilters,
    fixture: {
      ...state,
      vocabulary: {
        genres: searchGenresFixture,
        demographics: ['Josei', 'Seinen', 'Shoujo', 'Shounen'],
      },
      formId: 'showcase-search',
    },
    controls: [...stateControls, ...facetControls],
    presets: [
      {
        label: 'no filters',
        values: {
          'state.genre': '[]',
          'state.status': '[]',
          'state.scoreMin': '',
        },
      },
    ],
    stageClass: 'max-w-xs',
  },
  {
    slug: 'search-chips',
    title: 'SearchChips',
    owner: 'search',
    summary: 'Applied filters; each chip links to the URL without it.',
    component: SearchChips,
    fixture: { ...state, labels: searchChipLabelsFixture },
    controls: facetControls,
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'search-results',
    title: 'SearchResults',
    owner: 'search',
    summary:
      'Hits in each catalog’s card: posters, books, songs, portraits or rows.',
    component: SearchResults,
    fixture: {
      heading: 'Anime results for “samurai”',
      anime: searchAnimeFixture,
      rows: [],
    },
    controls: [
      { name: 'heading', label: 'Heading', kind: 'text' },
      {
        name: 'layout',
        label: 'Row layout',
        kind: 'select',
        options: ['books', 'songs', 'people', 'list'],
      },
      { name: 'canList', label: 'List view markup', kind: 'boolean' },
    ],
    presets: [
      {
        label: 'rows',
        values: { anime: '[]', rows: JSON.stringify(searchRowsFixture) },
      },
    ],
    stageClass: 'max-w-4xl',
  },
  {
    slug: 'search-pagination',
    title: 'SearchPagination',
    owner: 'search',
    summary: 'Numbered links with gaps; the current page is aria-current.',
    component: SearchPagination,
    fixture: { ...state, pageCount: 20 },
    controls: [
      { name: 'state.page', label: 'Page', kind: 'number' },
      { name: 'pageCount', label: 'Page count', kind: 'number' },
    ],
    presets: [
      { label: 'first', values: { 'state.page': '1' } },
      { label: 'last', values: { 'state.page': '20' } },
      { label: 'single page', values: { pageCount: '1' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
