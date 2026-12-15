/**
 * Showcase entries for the section nav and the reader header pieces.
 *
 * @module domains/manga/showcase/entries-reader
 */
import type { ShowcaseEntry } from '@components/showcase'
import ChapterBreadcrumb from '../components/chapter-breadcrumb/chapter-breadcrumb.astro'
import ChapterTitleBlock from '../components/chapter-title-block/chapter-title-block.astro'
import MangaSectionNav from '../components/manga-section-nav/manga-section-nav.astro'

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
    slug: 'chapter-breadcrumb',
    title: 'ChapterBreadcrumb',
    owner: 'manga',
    summary: 'Manga › title › chapter trail above the reader.',
    component: ChapterBreadcrumb,
    fixture: {
      title: 'Berserk',
      mangaHref: '/manga/2/berserk',
      chapterNumber: 16,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'mangaHref', label: 'Manga link', kind: 'text' },
      { name: 'chapterNumber', label: 'Chapter', kind: 'number' },
    ],
    presets: [
      {
        label: 'long title',
        values: { title: 'The Quintessential Quintuplets Extra' },
      },
    ],
  },
  {
    slug: 'chapter-title-block',
    title: 'ChapterTitleBlock',
    owner: 'manga',
    summary: 'Eyebrow, display title and original title under the reader.',
    component: ChapterTitleBlock,
    fixture: {
      title: 'Berserk',
      originalTitle: 'ベルセルク',
      chapterNumber: 16,
      totalChapters: 380,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'originalTitle', label: 'Original title', kind: 'text' },
      { name: 'chapterNumber', label: 'Chapter', kind: 'number' },
      { name: 'totalChapters', label: 'Total chapters', kind: 'number' },
    ],
    presets: [
      { label: 'no total', values: { totalChapters: '' } },
      { label: 'no original title', values: { originalTitle: '' } },
    ],
  },
]
