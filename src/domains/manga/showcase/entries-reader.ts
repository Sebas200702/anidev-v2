/**
 * Showcase entries for the section nav.
 *
 * @module domains/manga/showcase/entries-reader
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaSectionNav from '@manga/components/manga-section-nav/manga-section-nav.astro'

export const mangaReaderEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-section-nav',
    title: 'MangaSectionNav',
    owner: 'manga',
    summary: 'In-page tabs: overview, chapters, characters, staff, related.',
    component: MangaSectionNav,
    fixture: {
      sections: [
        { id: 'overview', label: 'Overview' },
        { id: 'chapters', label: 'Chapters' },
        { id: 'characters', label: 'Characters' },
        { id: 'staff', label: 'Staff' },
        { id: 'related', label: 'Related' },
      ],
    },
    controls: [{ name: 'sections', label: 'Sections', kind: 'json' }],
    presets: [
      {
        label: 'two tabs',
        values: {
          sections:
            '[{"id":"overview","label":"Overview"},{"id":"chapters","label":"Chapters"}]',
        },
      },
    ],
  },
]
