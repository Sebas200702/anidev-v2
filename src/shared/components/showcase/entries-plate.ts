/**
 * Showcase entry for the plate caption.
 *
 * @module shared/components/showcase/entries-plate
 */
import PlateCaption from '@components/plate-caption/plate-caption.astro'
import type { ShowcaseEntry } from './types'

/** The mono caption under the home feature blocks. */
export const plateShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'plate-caption',
    title: 'PlateCaption',
    owner: 'shared',
    summary: 'Brand hairline and the facts of the block above it.',
    component: PlateCaption,
    fixture: { items: ['One Piece', 'Fall 1999', 'Toei Animation'] },
    controls: [{ name: 'items', label: 'Parts', kind: 'json' }],
    presets: [{ label: 'title only', values: { items: '["One Piece"]' } }],
    stageClass: 'w-full',
  },
]
