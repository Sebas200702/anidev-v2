/**
 * Showcase entry of the closing CTA shell.
 *
 * @module shared/components/showcase/entries-closing-cta
 */
import { ClosingCta } from '@components/closing-cta'
import type { ShowcaseEntry } from './types'

export const closingCtaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'closing-cta',
    title: 'ClosingCta',
    owner: 'shared',
    summary:
      "Full-width ground of a page's last section, with its pixel edge. Each CTA brings its heading and content.",
    component: ClosingCta,
    fixture: { headingId: 'showcase-closing-cta', tone: 'brand' },
    controls: [
      {
        name: 'tone',
        label: 'Tone',
        kind: 'select',
        options: ['brand', 'neutral'],
      },
    ],
  },
]
