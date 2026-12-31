/**
 * Publication rows of the manga detail aside, from the batch metadata catalog.
 *
 * @module domains/manga/utils/manga-detail-view/publication-rows
 * @remarks
 * Facts MyAnimeList does not carry (`manga_publication_info`): the latest
 * released chapter and its date, original and English publishers. Unknown
 * values are left out; the anime adaptation range has its own section.
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { InfoRow } from '@anime/components/anime-info-aside'
import { formatChapterDate } from '@manga/components/manga-chapter-list/format'
import type { MangaPublicationRow } from '@manga/repositories/manga-catalog'

/** Most publisher names shown per market. */
const MAX_PUBLISHERS = 3

const publishersOf = (publication: MangaPublicationRow, type: string): string =>
  [
    ...new Set(
      publication.publishers
        .filter((publisher) => publisher.type === type)
        .map(({ name }) => name)
    ),
  ]
    .slice(0, MAX_PUBLISHERS)
    .join(', ')

const latestChapter = (
  publication: MangaPublicationRow,
  locale?: Locale
): string => {
  if (publication.latestChapter === null) return ''
  const date = publication.latestChapterAt
    ? formatChapterDate(publication.latestChapterAt, locale)
    : undefined
  const label = translator(locale)('Ch. {number}', {
    number: Number(publication.latestChapter),
  })
  return date ? `${label} · ${date}` : label
}

/**
 * @param publication - Catalog facts; `undefined` before the work is ingested
 * @returns Rows in display order, unknown values left out
 */
export const buildPublicationRows = (
  publication: MangaPublicationRow | undefined,
  locale?: Locale
): InfoRow[] => {
  if (!publication) return []
  const rows: InfoRow[] = [
    { label: 'Latest chapter', value: latestChapter(publication, locale) },
    { label: 'Publisher', value: publishersOf(publication, 'Original') },
    { label: 'English', value: publishersOf(publication, 'English') },
  ]
  return rows.filter(({ value }) => value !== '')
}
