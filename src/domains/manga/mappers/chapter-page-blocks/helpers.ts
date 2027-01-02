/**
 * Helpers of the chapter page blocks mapper.
 *
 * @module domains/manga/mappers/chapter-page-blocks/helpers
 */
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { MangaFullDetails } from '@manga/types'
import type {
  ItemNav,
  ItemNavCard,
} from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import type { PageChapter } from './types'

/** `Chapter 118`, or the stored title. */
export const chapterTitle = (
  number: number,
  title?: string | null,
  locale?: Locale
): string => title?.trim() || translator(locale)('Chapter {number}', { number })

const toCard = (
  malId: number,
  { id, number, title, volume }: PageChapter,
  hrefFor: (chapterId: number | string) => string,
  isNext: boolean,
  locale?: Locale
): ItemNavCard => ({
  label: [
    translator(locale)('Ch. {number}', { number }),
    isNext ? translator(locale)('Next') : '',
  ]
    .filter(Boolean)
    .join(' · '),
  title: chapterTitle(number, title, locale),
  href: hrefFor(id),
  imageUrl: chapterCoverUrl(malId, volume),
})

/** Previous / next chapter around one, each with the cover of its volume. */
export const buildChapterNav = (
  malId: number,
  chapterId: number | string,
  chapters: readonly PageChapter[],
  hrefFor: (chapterId: number | string) => string,
  locale?: Locale
): ItemNav => {
  const ordered = [...chapters].sort((a, b) => a.number - b.number)
  const index = ordered.findIndex(({ id }) => id === chapterId)
  if (index < 0) return {}
  const previous = ordered[index - 1]
  const next = ordered[index + 1]
  return {
    previous: previous
      ? toCard(malId, previous, hrefFor, false, locale)
      : undefined,
    next: next ? toCard(malId, next, hrefFor, true, locale) : undefined,
  }
}

const countLabel = (
  chapters: number | null,
  volumes: number | null,
  locale?: Locale
) =>
  [
    chapters ? translator(locale)('{count} ch', { count: chapters }) : '',
    volumes ? `${volumes} vol` : '',
  ]
    .filter(Boolean)
    .join(' · ')

/** Score, authors, format with counts, status with year and magazine. */
export const buildMangaMeta = (
  manga: MangaFullDetails,
  locale?: Locale
): MetaItem[] => {
  const counts = countLabel(manga.chapters, manga.volumes, locale)
  const items: MetaItem[] = [
    {
      icon: 'star',
      label: manga.score ? String(manga.score) : '',
      tone: 'accent',
    },
    { icon: 'artist', label: manga.staff.map(({ name }) => name).join(' · ') },
    {
      icon: 'book',
      label: [localizeValue(locale, manga.type), counts]
        .filter(Boolean)
        .join(' · '),
    },
    {
      icon: 'calendar',
      label: [
        localizeValue(locale, formatMangaStatus(manga.status)),
        manga.year,
      ]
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
