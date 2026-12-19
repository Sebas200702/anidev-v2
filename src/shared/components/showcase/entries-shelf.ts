/**
 * Showcase entry for the shelf rail.
 *
 * @module shared/components/showcase/entries-shelf
 */
import ShelfRailDemo from '@components/shelf-rail/showcase-demo.astro'
import { SHELF_RAIL_COLUMNS } from '@components/shelf-rail/constants'
import type { ShowcaseEntry } from './types'

/** The titled horizontal rail of cards behind every home shelf. */
export const shelfShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'shelf-rail',
    title: 'ShelfRail',
    owner: 'shared',
    summary:
      'Titled horizontal rail with prev/next controls; a whole number of ' +
      'cards fills each page. Filled here with sample placeholder tiles.',
    component: ShelfRailDemo,
    fixture: {
      headingId: 'showcase-shelf-heading',
      title: 'Popular Romance anime',
      kanji: '恋愛',
      detail: '2013–2019',
      viewAllHref: '/search/anime/genre-romance',
      shape: 'poster',
      count: 12,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Kanji', kind: 'text' },
      { name: 'detail', label: 'Era chip', kind: 'text' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
      {
        name: 'shape',
        label: 'Card shape',
        kind: 'select',
        options: Object.keys(SHELF_RAIL_COLUMNS),
      },
      {
        name: 'count',
        label: 'Sample cards',
        kind: 'number',
        placeholder: '12',
      },
    ],
    presets: [
      { label: 'poster shelf', values: { shape: 'poster' } },
      {
        label: 'square shelf',
        values: { shape: 'square', title: 'Popular openings', kanji: '音楽' },
      },
      { label: 'bare heading', values: { kanji: '', detail: '' } },
      { label: 'short rail', values: { count: '3' } },
    ],
    stageClass: 'w-full',
  },
]
