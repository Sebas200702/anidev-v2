/**
 * Showcase entries for the manga domain's components.
 *
 * @module domains/manga/showcase/entries
 * @see {@link module:pages/showcase}
 */
import type { ShowcaseEntry } from '@components/showcase'
import ChapterBreadcrumb from '../components/chapter-breadcrumb/chapter-breadcrumb.astro'
import ChapterTitleBlock from '../components/chapter-title-block/chapter-title-block.astro'
import MangaChapterList from '../components/manga-chapter-list/manga-chapter-list.astro'
import MangaChapterPager from '../components/manga-chapter-pager/manga-chapter-pager.astro'
import MangaReadButton from '../components/manga-read-button/manga-read-button.astro'
import MangaHero from '../components/manga-hero/manga-hero.astro'
import MangaSectionNav from '../components/manga-section-nav/manga-section-nav.astro'
import {
  mangaChapterListFixture,
  mangaHeroFixture,
  mangaReadButtonFixture,
} from './fixtures'
import { loadMangaChapterList, loadMangaHero } from './loaders'

/** Every manga component, in index order. */
export const mangaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-hero',
    title: 'MangaHero',
    owner: 'manga',
    summary: 'Detail banner, cover, title block and score.',
    component: MangaHero,
    fixture: { details: mangaHeroFixture, readHref: '/manga/2/chapter/1' },
    load: loadMangaHero,
    controls: [
      { name: 'details.title', label: 'Title', kind: 'text' },
      { name: 'details.status', label: 'Status', kind: 'text' },
      { name: 'details.score', label: 'Score', kind: 'number' },
      { name: 'readHref', label: 'Read link', kind: 'text' },
    ],
    presets: [
      { label: 'unscored', values: { 'details.score': '0' } },
      { label: 'no read link', values: { readHref: '' } },
    ],
  },
  {
    slug: 'manga-read-button',
    title: 'MangaReadButton',
    owner: 'manga',
    summary:
      'Hero "Start reading": known chapter, loading list, disabled (no chapters).',
    component: MangaReadButton,
    fixture: mangaReadButtonFixture,
    controls: [
      { name: 'state.pending', label: 'List pending', kind: 'boolean' },
      { name: 'state.chapters', label: 'Chapters (JSON)', kind: 'json' },
    ],
    presets: [
      { label: 'known', values: {} },
      {
        label: 'loading (unknown)',
        values: { 'state.pending': 'true', 'state.chapters': '[]' },
      },
      { label: 'disabled', values: { 'state.chapters': '[]' } },
    ],
  },
  {
    slug: 'manga-chapter-list',
    title: 'MangaChapterList',
    owner: 'manga',
    summary: 'Language picker and chapter rows; hydrates silently.',
    component: MangaChapterList,
    fixture: mangaChapterListFixture,
    load: loadMangaChapterList,
    controls: [
      { name: 'language', label: 'Language', kind: 'text' },
      { name: 'state.refreshing', label: 'Searching', kind: 'boolean' },
      { name: 'state.chapters', label: 'Chapters (JSON)', kind: 'json' },
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'volumes', label: 'Volumes', kind: 'number' },
    ],
    presets: [
      { label: 'spanish', values: { language: 'es-419' } },
      { label: 'page 2', values: { page: '2' } },
      {
        label: 'searching',
        values: { 'state.refreshing': 'true', 'state.chapters': '[]' },
      },
    ],
  },
  {
    slug: 'manga-chapter-pager',
    title: 'MangaChapterPager',
    owner: 'manga',
    summary: 'Newer / older links of the 100-per-page chapter list.',
    component: MangaChapterPager,
    fixture: {
      page: 2,
      pageCount: 3,
      hrefs: ['?', '?chapters=2', '?chapters=3'],
    },
    controls: [
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'pageCount', label: 'Pages', kind: 'number' },
    ],
    presets: [
      { label: 'first page', values: { page: '1' } },
      { label: 'single page', values: { page: '1', pageCount: '1' } },
    ],
  },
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
