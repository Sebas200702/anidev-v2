/**
 * Showcase entries for the search form: bar, tabs, filters and chips.
 *
 * @module domains/search/showcase/entries
 * @remarks
 * The components are pure views of a URL state; their `load` resolves what the
 * route resolves around it (trending keyword, catalog counts, vocabulary,
 * facet names — {@link module:domains/search/showcase/loaders-form}), with the
 * fixture as fallback. Control names are dot paths into the single `state`
 * prop.
 *
 * @see {@link module:pages/showcase}
 */
import SearchBar from '@search/components/search-bar/search-bar.astro'
import SearchChips from '@search/components/search-chips/search-chips.astro'
import SearchFilters from '@search/components/search-filters/search-filters.astro'
import SearchTabs from '@search/components/search-tabs/search-tabs.astro'
import {
  searchChipLabelsFixture,
  searchGenresFixture,
  searchStateFixture,
} from '@search/fixtures'
import {
  CATALOG_SEARCH_TYPES,
  SEARCH_PAGE_TYPES,
  SEARCH_SEASONS,
} from '@search/constants'
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'
import { z } from 'zod'
import { loadBar, loadChips, loadFilters, loadTabs } from './loaders-form'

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

/** The search form components, in page order. */
export const searchShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-bar',
    title: 'SearchBar',
    owner: 'search',
    summary: 'GET form to /search; the route redirects to the composed URL.',
    component: SearchBar,
    fixture: { formId: 'showcase-search', type: 'anime', q: 'samurai' },
    load: loadBar,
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
    load: loadTabs,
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
    load: loadFilters,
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
    load: loadChips,
    controls: facetControls,
    stageClass: 'max-w-3xl',
  },
]
