/**
 * Showcase entry for the stepped score corner.
 *
 * @module shared/components/showcase/entries-cards
 */
import { ScoreCorner } from '@components/score-corner'
import type { ShowcaseEntry } from './types'

/** Details shared by the catalog cards. */
export const cardShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'score-corner',
    title: 'ScoreCorner',
    owner: 'shared',
    summary: 'Stepped score corner of a cover card, two sizes.',
    component: ScoreCorner,
    fixture: { score: 9.24, size: 'lg' },
    controls: [
      { name: 'score', label: 'Score', kind: 'text' },
      { name: 'size', label: 'Size', kind: 'select', options: ['lg', 'sm'] },
    ],
    presets: [{ label: 'small', values: { size: 'sm' } }],
    stageClass:
      'border-border relative mx-auto h-48 w-32 overflow-hidden rounded-lg border bg-surface-raised',
  },
]
