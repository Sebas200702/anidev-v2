/**
 * Showcase entry for the shared section heading.
 *
 * @module shared/components/showcase/entries-heading
 */
import { SectionHeading } from '@components/section-heading'
import { SectionViewAll } from '@components/section-view-all'
import type { ShowcaseEntry } from './types'

/** The kanji-backed heading row of detail tabs and home sections. */
export const headingShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'section-heading',
    title: 'SectionHeading',
    owner: 'shared',
    summary:
      'Pixel emblem, uppercase title, Japanese word and the stepped title line, with an optional View all link.',
    component: SectionHeading,
    fixture: {
      headingId: 'showcase-heading',
      title: 'Popular Romance',
      kanji: '恋愛',
      viewAllHref: '/search?type=anime&genre=Romance&sort=popularity',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese word', kind: 'text' },
      { name: 'note', label: 'Note', kind: 'text' },
      { name: 'count', label: 'Count', kind: 'text' },
      {
        name: 'variant',
        label: 'Variant',
        kind: 'select',
        options: ['', 'flush', 'lobby', 'showcase', 'specimen'],
      },
      { name: 'size', label: 'Size', kind: 'select', options: ['md', 'lg'] },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
      { name: 'viewAllLabel', label: 'View all label', kind: 'text' },
    ],
    presets: [
      { label: 'shelf', values: { title: 'Popular Romance', kanji: '恋愛' } },
      { label: 'no kanji', values: { kanji: '' } },
      { label: 'no link', values: { viewAllHref: '' } },
    ],
  },
  {
    slug: 'section-view-all',
    title: 'SectionViewAll',
    owner: 'shared',
    summary: 'The rule-style View all link of a section, header or phone row.',
    component: SectionViewAll,
    fixture: {
      title: 'Popular Romance',
      href: '/search/anime',
      placement: 'header',
    },
    controls: [
      { name: 'label', label: 'Label', kind: 'text' },
      {
        name: 'placement',
        label: 'Placement',
        kind: 'select',
        options: ['header', 'below'],
      },
      {
        name: 'variant',
        label: 'Variant',
        kind: 'select',
        options: ['arrow', 'chevron', 'text'],
      },
    ],
  },
]
