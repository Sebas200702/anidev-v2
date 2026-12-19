/**
 * Showcase entries for the manga page actions and related works.
 *
 * @module domains/manga/showcase/entries-page
 * @remarks Fixture-only: the page route passes the manga, chapters and links.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { animeCardFixture } from '@anime/fixtures'
import { MangaPageActions } from '@manga/components/manga-page-actions'
import { MangaRelated } from '@manga/components/manga-related'
import type { MangaCard } from '@manga/types'
import { mangaChapterListFixture } from './fixtures'

const relatedManga: MangaCard = {
  malId: 3,
  title: 'Berserk of Gluttony',
  type: 'manga',
  year: 2018,
  status: 'Publishing',
  score: 7.4,
  chapters: 40,
  imageUrl: '/placeholder.webp',
  smallImageUrl: '/placeholder.webp',
  altImageText: 'Cover of Berserk of Gluttony',
}

/** Hero action buttons and the related anime/works section. */
export const mangaPageEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-page-actions',
    title: 'MangaPageActions',
    owner: 'manga',
    summary: 'Hero buttons of a manga page: read, add to queue and share.',
    component: MangaPageActions,
    fixture: {
      malId: 2,
      title: 'Berserk',
      artworkUrl: '/placeholder.webp',
      mangaType: 'manga',
      chapters: { ...mangaChapterListFixture.state, activeLanguage: 'en' },
      language: 'en',
      chaptersHref: '/manga/2/berserk/chapters',
      shareUrl: 'https://anidev.app/manga/2/berserk',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'mangaType', label: 'Type', kind: 'text' },
      { name: 'language', label: 'Language', kind: 'text' },
      { name: 'chaptersHref', label: 'Chapters link', kind: 'text' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'manga-related',
    title: 'MangaRelated',
    owner: 'manga',
    summary:
      'Related anime and printed works: a capped summary with a view-all link, or the full tab.',
    component: MangaRelated,
    fixture: {
      anime: [animeCardFixture],
      works: [{ relation: 'Adaptation', manga: relatedManga }],
      viewAllHref: '/manga/2/berserk/related',
    },
    controls: [
      { name: 'limit', label: 'Limit (empty = full tab)', kind: 'number' },
      { name: 'viewAllHref', label: 'View all link', kind: 'text' },
    ],
    presets: [
      { label: 'full tab', values: {} },
      { label: 'summary', values: { limit: '1' } },
    ],
  },
]
