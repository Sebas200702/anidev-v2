/**
 * Showcase entries for the search results area: header, results grid,
 * pagination and empty state.
 *
 * @module domains/search/showcase/entries-results
 * @remarks
 * Each `load` builds the props the `/search` route passes for the fixture's
 * filtered search ({@link module:domains/search/showcase/loaders}); the
 * fixture is the fallback. Control names are dot paths into the single
 * `state` prop.
 *
 * @see {@link module:pages/showcase}
 */
import SearchEmpty from '@search/components/search-empty/search-empty.astro'
import SearchHeader from '@search/components/search-header/search-header.astro'
import SearchPagination from '@search/components/search-pagination/search-pagination.astro'
import SearchResults from '@search/components/search-results/search-results.astro'
import { SEARCH_PAGE_TYPES } from '@search/constants'
import {
  searchAnimeFixture,
  searchRowsFixture,
  searchStateFixture,
} from '@search/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadEmpty, loadHeader, loadPagination, loadResults } from './loaders'

const state = { state: searchStateFixture }

/** The results area of the search page, in page order. */
export const searchResultsShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-header',
    title: 'SearchHeader',
    owner: 'search',
    summary: 'Eyebrow, mono heading and results summary of the search page.',
    component: SearchHeader,
    fixture: {
      eyebrow: 'Search / Anime',
      heading: 'Anime results for “samurai”',
      summary: '240 results · filtered by genre and score',
    },
    load: loadHeader,
    controls: [
      { name: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { name: 'heading', label: 'Heading', kind: 'text' },
      { name: 'summary', label: 'Summary', kind: 'text' },
      { name: 'isCentered', label: 'Centered', kind: 'boolean' },
    ],
    presets: [
      {
        label: 'landing',
        values: {
          eyebrow: 'Search',
          heading: 'Find anything in AniDev',
          summary: '',
          isCentered: 'true',
        },
      },
    ],
    stageClass: 'max-w-4xl',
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
    load: loadResults,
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
    load: loadPagination,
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
  {
    slug: 'search-empty',
    title: 'SearchEmpty',
    owner: 'search',
    summary: 'Illustrated no-results state with the ways out, links only.',
    component: SearchEmpty,
    fixture: { state: { ...searchStateFixture, page: 1 }, filterCount: 2 },
    load: loadEmpty,
    controls: [
      { name: 'state.q', label: 'Keyword', kind: 'text' },
      {
        name: 'state.type',
        label: 'Catalog',
        kind: 'select',
        options: SEARCH_PAGE_TYPES,
      },
      { name: 'state.page', label: 'Page', kind: 'number' },
      { name: 'filterCount', label: 'Applied filters', kind: 'number' },
    ],
    presets: [
      { label: 'no filters', values: { filterCount: '0' } },
      { label: 'past last page', values: { 'state.page': '9' } },
      { label: 'no query', values: { 'state.q': '', filterCount: '0' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
