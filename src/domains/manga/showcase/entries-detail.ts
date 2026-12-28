/**
 * Showcase entries of the manga detail page sections.
 *
 * @module domains/manga/showcase/entries-detail
 * @remarks Fixture-only: the page route passes the chain.
 */
import type { ShowcaseEntry } from '@components/showcase'
import MangaReadingOrder from '@manga/components/manga-reading-order/manga-reading-order.astro'

const PARTS = [
  'Phantom Blood',
  'Battle Tendency',
  'Stardust Crusaders',
  'Diamond Is Unbreakable',
]

const entries = PARTS.map((title, index) => ({
  malId: index + 1,
  position: index + 1,
  href: `/manga/${index + 1}/part-${index + 1}`,
  title,
  titleEnglish: null,
  imageUrl: '/placeholder.webp',
  meta: `Manga · ${1987 + index * 2} · ${5 + index * 4} vol`,
  isCurrent: index === 1,
}))

/** The full reading order tab. */
export const mangaDetailEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'manga-reading-order',
    title: 'MangaReadingOrder',
    owner: 'manga',
    summary: 'Every title of a manga chain on the watch order timeline.',
    component: MangaReadingOrder,
    fixture: { entries },
    controls: [{ name: 'entries', label: 'Entries (JSON)', kind: 'json' }],
    stageClass: 'max-w-4xl',
  },
]
