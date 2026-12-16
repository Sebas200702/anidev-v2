/**
 * Showcase entry for the shared section heading.
 *
 * @module shared/components/showcase/entries-heading
 */
import { SectionHeading } from '@components/section-heading'
import type { ShowcaseEntry } from './types'

/** The kanji-backed heading row of detail tabs and home sections. */
export const headingShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'section-heading',
    title: 'SectionHeading',
    owner: 'shared',
    summary:
      'Uppercase heading after an accent bar, a faint Japanese name behind it and an optional View all link.',
    component: SectionHeading,
    fixture: {
      headingId: 'showcase-heading',
      title: 'Popular Romance',
      kanji: '恋愛',
      viewAllHref: '/search?type=anime&genre=Romance&sort=popularity',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
      { name: 'viewAllLabel', label: 'View all label', kind: 'text' },
    ],
    presets: [
      { label: 'shelf', values: { title: 'Popular Romance', kanji: '恋愛' } },
      { label: 'no kanji', values: { kanji: '' } },
      { label: 'no link', values: { viewAllHref: '' } },
    ],
  },
]
