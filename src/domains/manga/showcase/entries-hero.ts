/**
 * Showcase entries for the manga hero and its read button.
 *
 * @module domains/manga/showcase/entries-hero
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaHero from '@manga/components/manga-hero/manga-hero.astro'
import MangaReadButton from '@manga/components/manga-read-button/manga-read-button.astro'
import { mangaHeroFixture, mangaReadButtonFixture } from './fixtures'
import { loadMangaHero } from './loaders'

export const mangaHeroEntries: readonly ShowcaseEntry[] = [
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
]
