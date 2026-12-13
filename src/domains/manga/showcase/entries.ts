/**
 * Showcase entries for the manga domain's components.
 *
 * @module domains/manga/showcase/entries
 * @see {@link module:pages/showcase}
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaChapterList from '../components/manga-chapter-list/manga-chapter-list.astro'
import MangaHero from '../components/manga-hero/manga-hero.astro'
import { mangaChapterListFixture, mangaHeroFixture } from './fixtures'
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
    slug: 'manga-chapter-list',
    title: 'MangaChapterList',
    owner: 'manga',
    summary: 'Language picker and chapter rows; hydrates silently.',
    component: MangaChapterList,
    fixture: mangaChapterListFixture,
    load: loadMangaChapterList,
    controls: [{ name: 'language', label: 'Language', kind: 'text' }],
    presets: [{ label: 'spanish', values: { language: 'es-419' } }],
  },
]
