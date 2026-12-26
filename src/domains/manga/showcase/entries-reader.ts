/**
 * Showcase entries of the section nav and the reader's reading order.
 *
 * @module domains/manga/showcase/entries-reader
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaReaderOrder from '@manga/components/manga-reader-order/manga-reader-order.astro'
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
  {
    slug: 'manga-reader-order',
    title: 'MangaReaderOrder',
    owner: 'manga',
    summary: 'Reading order under the chapter reader, the current work tagged.',
    component: MangaReaderOrder,
    fixture: {
      entries: ['Phantom Blood', 'Battle Tendency', 'Stardust Crusaders'].map(
        (title, index) => ({
          position: index + 1,
          href: '#',
          title,
          imageUrl: '/placeholder.webp',
          meta: 'Manga · 1987',
          isCurrent: index === 1,
        })
      ),
    },
    controls: [{ name: 'entries', label: 'Entries (JSON)', kind: 'json' }],
    presets: [],
  },
]
