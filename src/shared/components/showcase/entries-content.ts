/**
 * Showcase entries for the long-form content components.
 *
 * @module shared/components/showcase/entries-content
 */
import { RelatedPages, SectionTitle } from '@components/content-blocks'
import { IconDatabase } from '@tabler/icons-react'
import { textControl } from './controls'
import type { ShowcaseEntry } from './types'
import { contentBlockShowcaseEntries } from './entries-content-blocks'
import { contentPageShowcaseEntries } from './entries-content-pages'

export const contentShowcaseEntries: readonly ShowcaseEntry[] = [
  ...contentPageShowcaseEntries,
  ...contentBlockShowcaseEntries,
  {
    slug: 'section-title',
    title: 'SectionTitle',
    owner: 'shared',
    summary:
      'Content section heading: icon tile, mono title, faint kanji and number.',
    component: SectionTitle,
    fixture: {
      headingId: 'demo-heading',
      title: 'What we store',
      kanji: '保管',
      icon: IconDatabase,
      number: '02',
    },
    controls: [
      textControl('title', 'Title'),
      textControl('kanji', 'Japanese backdrop'),
      textControl('number', 'Number'),
    ],
    presets: [{ label: 'no number', values: { number: '' } }],
  },
  {
    slug: 'related-pages',
    title: 'RelatedPages',
    owner: 'shared',
    summary: 'Closing strip of links to the other information pages.',
    component: RelatedPages,
    fixture: { current: '/faq' },
    controls: [textControl('current', 'Current path')],
    presets: [{ label: 'privacy', values: { current: '/privacy' } }],
  },
]
