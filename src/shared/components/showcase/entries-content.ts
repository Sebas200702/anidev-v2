/**
 * Showcase entries for the long-form content components.
 *
 * @module shared/components/showcase/entries-content
 */
import {
  ContactArt,
  ExpectArt,
  FaqArt,
  HelpArt,
  PrivacyArt,
  TermsArt,
} from '@components/illustrations'
import { RelatedPages, SectionTitle } from '@components/content-blocks'
import { IconDatabase } from '@tabler/icons-react'
import { textControl } from './controls'
import type { ShowcaseEntry } from './types'
import { artEntry } from './entries-content-fixtures'
import { contentBlockShowcaseEntries } from './entries-content-blocks'
import { contentPageShowcaseEntries } from './entries-content-pages'

export const contentShowcaseEntries: readonly ShowcaseEntry[] = [
  ...contentPageShowcaseEntries,
  ...contentBlockShowcaseEntries,
  artEntry(
    'faq-art',
    'FaqArt',
    'Hero illustration: question and answer bubbles with sparks.',
    FaqArt
  ),
  artEntry(
    'contact-art',
    'ContactArt',
    'Hero illustration: envelope with signal arcs.',
    ContactArt
  ),
  artEntry(
    'privacy-art',
    'PrivacyArt',
    'Hero illustration: shield and lock between two data cards.',
    PrivacyArt
  ),
  artEntry(
    'terms-art',
    'TermsArt',
    'Hero illustration: document with checkmarks and a seal.',
    TermsArt
  ),
  artEntry(
    'help-art',
    'HelpArt',
    'Small illustration: lifebuoy, for the help card.',
    HelpArt
  ),
  artEntry(
    'expect-art',
    'ExpectArt',
    'Small illustration: clock and envelope.',
    ExpectArt
  ),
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
