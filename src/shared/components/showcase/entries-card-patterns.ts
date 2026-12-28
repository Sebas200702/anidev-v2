/**
 * Showcase entries of the two card patterns: tile and row.
 *
 * @module shared/components/showcase/entries-card-patterns
 */
import { CardRow } from '@components/card-row'
import { CardTile } from '@components/card-tile'
import type { ShowcaseEntry } from './types'

/** The bases every catalog card is built on. */
export const cardPatternShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'card-tile',
    title: 'CardTile',
    owner: 'shared',
    summary: 'Vertical card: pixel-cornered art, details below it.',
    component: CardTile,
    fixture: {
      title: 'Sousou no Frieren',
      href: '/search',
      meta: 'TV · Fall 2023',
      shape: 'portrait',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'meta', label: 'Meta', kind: 'text' },
      {
        name: 'shape',
        label: 'Shape',
        kind: 'select',
        options: ['portrait', 'square', 'wide'],
      },
      { name: 'volume', label: 'Book', kind: 'boolean' },
    ],
    presets: [{ label: 'book', values: { volume: 'true' } }],
    stageClass: 'mx-auto flex w-44',
  },
  {
    slug: 'card-row',
    title: 'CardRow',
    owner: 'shared',
    summary: 'Horizontal card: plain small art, title, meta and a right end.',
    component: CardRow,
    fixture: {
      title: 'Berserk',
      href: '/search',
      meta: 'Manga · 1989',
      thumb: 'portrait',
      arrow: true,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'meta', label: 'Meta', kind: 'text' },
      {
        name: 'thumb',
        label: 'Art',
        kind: 'select',
        options: ['portrait', 'square', 'wide', 'book'],
      },
      { name: 'arrow', label: 'Arrow', kind: 'boolean' },
      { name: 'current', label: 'Current', kind: 'boolean' },
    ],
    stageClass: 'max-w-xl',
  },
]
