/**
 * Showcase entries for the search page views: top result, landing, all.
 *
 * @module domains/search/showcase/entries-page
 * @remarks
 * Each `load` asks the search page service for the view the `/search` route
 * renders ({@link module:domains/search/showcase/loaders-cards}); the fixture
 * is the fallback.
 *
 * @see {@link module:pages/showcase}
 */
import SearchAllSections from '@search/components/search-all-sections/search-all-sections.astro'
import SearchLanding from '@search/components/search-landing/search-landing.astro'
import SearchTopResult from '@search/components/search-top-result/search-top-result.astro'
import {
  searchAllGroupsFixture,
  searchLandingFixture,
  searchTopResultFixture,
} from '@search/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadAllSections, loadLanding, loadTopResult } from './loaders-cards'

const SHAPES = ['poster', 'book', 'square', 'round', 'logo'] as const

/** Views of the search page above and around the results. */
export const searchPageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'search-top-result',
    title: 'SearchTopResult',
    owner: 'search',
    summary:
      'Leading result as a horizontal card on its art in brand-blue duotone.',
    component: SearchTopResult,
    fixture: { view: searchTopResultFixture },
    load: loadTopResult,
    controls: [
      { name: 'view.label', label: 'Label', kind: 'text' },
      { name: 'view.why', label: 'Why', kind: 'text' },
      { name: 'view.title', label: 'Title', kind: 'text' },
      {
        name: 'view.shape',
        label: 'Image shape',
        kind: 'select',
        options: SHAPES,
      },
      { name: 'view.imageUrl', label: 'Image URL', kind: 'text' },
      { name: 'view.backdropUrl', label: 'Backdrop URL', kind: 'text' },
      { name: 'view.status', label: 'Status', kind: 'text' },
    ],
    presets: [
      { label: 'portrait', values: { 'view.shape': 'round' } },
      {
        label: 'no image',
        values: { 'view.imageUrl': '', 'view.title': 'LaLa' },
      },
    ],
    stageClass: 'max-w-5xl',
  },
  {
    slug: 'search-landing',
    title: 'SearchLanding',
    owner: 'search',
    summary: 'The /search page before a query: trending, recents, catalogs.',
    component: SearchLanding,
    fixture: { view: searchLandingFixture },
    load: loadLanding,
    controls: [],
    stageClass: 'max-w-5xl',
  },
  {
    slug: 'search-all-sections',
    title: 'SearchAllSections',
    owner: 'search',
    summary: 'Every catalog’s best matches; empty catalogs in one line.',
    component: SearchAllSections,
    fixture: { q: 'frieren', groups: searchAllGroupsFixture },
    load: loadAllSections,
    controls: [{ name: 'q', label: 'Query', kind: 'text' }],
    stageClass: 'max-w-5xl',
  },
]
