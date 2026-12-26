/**
 * Helpers of the chapter page blocks mapper.
 *
 * @module domains/manga/mappers/chapter-page-blocks/helpers
 */
import type { MangaFullDetails } from '@manga/types'
import type {
  ItemNav,
  ItemNavCard,
} from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'
import type { PageChapter } from './types'

/** `Chapter 118`, or the stored title. */
export const chapterTitle = (number: number, title?: string | null): string =>
  title?.trim() || `Chapter ${number}`

const toCard = (
  { id, number, title }: PageChapter,
  hrefFor: (chapterId: number | string) => string,
  isNext: boolean,
  imageUrl?: string
): ItemNavCard => ({
  label: `Ch. ${number}${isNext ? ' · Next' : ''}`,
  title: chapterTitle(number, title),
  href: hrefFor(id),
  imageUrl,
})

/** Previous / next chapter around one, by chapter number. */
export const buildChapterNav = (
  chapterId: number | string,
  chapters: readonly PageChapter[],
  hrefFor: (chapterId: number | string) => string,
  /** The manga cover: chapters have no artwork of their own. */
  imageUrl?: string
): ItemNav => {
  const ordered = [...chapters].sort((a, b) => a.number - b.number)
  const index = ordered.findIndex(({ id }) => id === chapterId)
  if (index < 0) return {}
  const previous = ordered[index - 1]
  const next = ordered[index + 1]
  return {
    previous: previous ? toCard(previous, hrefFor, false, imageUrl) : undefined,
    next: next ? toCard(next, hrefFor, true, imageUrl) : undefined,
  }
}

const countLabel = (chapters: number | null, volumes: number | null) =>
  [chapters ? `${chapters} ch` : '', volumes ? `${volumes} vol` : '']
    .filter(Boolean)
    .join(' · ')

/** Score, authors, format with counts, status with year and magazine. */
export const buildMangaMeta = (manga: MangaFullDetails): MetaItem[] => {
  const counts = countLabel(manga.chapters, manga.volumes)
  const items: MetaItem[] = [
    {
      icon: 'star',
      label: manga.score ? String(manga.score) : '',
      tone: 'accent',
    },
    { icon: 'artist', label: manga.staff.map(({ name }) => name).join(' · ') },
    {
      icon: 'book',
      label: [manga.type, counts].filter(Boolean).join(' · '),
    },
    {
      icon: 'calendar',
      label: [formatMangaStatus(manga.status), manga.year]
        .filter(Boolean)
        .join(' · '),
    },
    { icon: 'magazine', label: manga.serialization ?? '' },
  ]
  return items.filter(({ label }) => label !== '')
}

/**
 * Readable publishing status: `CURRENTLY_PUBLISHING` → `Publishing`,
 * `FINISHED` → `Finished`, anything else in sentence case.
 */
export const formatMangaStatus = (status: string): string => {
  const words = status
    .toLowerCase()
    .replace(/^currently_/, '')
    .split(/[_\s]+/)
  const text = words.filter(Boolean).join(' ')
  return text ? text[0].toUpperCase() + text.slice(1) : ''
}
