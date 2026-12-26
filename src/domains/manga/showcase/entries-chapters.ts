/**
 * Showcase entries for the chapter list and its pager.
 *
 * @module domains/manga/showcase/entries-chapters
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaChapterList from '@manga/components/manga-chapter-list/manga-chapter-list.astro'
import MangaChapterPager from '@manga/components/manga-chapter-pager/manga-chapter-pager.astro'
import { mangaChapterListFixture } from './fixtures'
import { loadMangaChapterList } from './loaders'

/** Preset for an in-flight chapter search at the given loader phase. */
const searchingPreset = (label: string, loaderPhase: string) => ({
  label,
  values: {
    'state.refreshing': 'true',
    'state.chapters': '[]',
    loaderPhase,
  },
})

export const mangaChapterEntries: readonly ShowcaseEntry[] = [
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
      {
        name: 'loaderPhase',
        label: 'Loader phase (no chapters)',
        kind: 'select',
        options: ['searching', 'still-looking', 'gave-up'],
      },
      { name: 'state.refreshing', label: 'Searching', kind: 'boolean' },
      { name: 'state.chapters', label: 'Chapters (JSON)', kind: 'json' },
      { name: 'state.catalog', label: 'Catalog (JSON)', kind: 'json' },
      { name: 'page', label: 'Page', kind: 'number' },
      {
        name: 'order',
        label: 'Order',
        kind: 'select',
        options: ['newest', 'oldest'],
      },
    ],
    presets: [
      { label: 'spanish', values: { language: 'es-419' } },
      { label: 'page 2', values: { page: '2' } },
      {
        label: 'catalog only',
        values: {
          'state.chapters': '[]',
          'state.catalog':
            '[{"id":"n2","number":2,"title":"Second","pageCount":null,"volume":1,"publishedAt":"2024-02-01","thumbnailUrl":"/media/manga/13/volume/1?w=96"},{"id":"n1","number":1,"title":null,"pageCount":null,"volume":1,"publishedAt":null,"thumbnailUrl":"/media/manga/13/volume/1?w=96"}]',
        },
      },
      searchingPreset('searching', 'searching'),
      searchingPreset('still looking', 'still-looking'),
      {
        label: 'no chapters found',
        values: { 'state.chapters': '[]', loaderPhase: 'gave-up' },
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
]
