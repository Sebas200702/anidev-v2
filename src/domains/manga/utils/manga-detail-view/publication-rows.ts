/**
 * Publication rows of the manga detail aside, from the batch metadata catalog.
 *
 * @module domains/manga/utils/manga-detail-view/publication-rows
 * @remarks
 * Facts MyAnimeList does not carry (`manga_publication_info`): the latest
 * released chapter and its date, original and English publishers, and the
 * chapters the anime adaptation covers. Unknown values are left out.
 */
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

const latestChapter = (publication: MangaPublicationRow): string => {
  if (publication.latestChapter === null) return ''
  const date = publication.latestChapterAt
    ? formatChapterDate(publication.latestChapterAt)
    : undefined
  const label = `Ch. ${Number(publication.latestChapter)}`
  return date ? `${label} · ${date}` : label
}

const animeRange = ({ animeStart, animeEnd }: MangaPublicationRow): string =>
  animeStart && animeEnd
    ? `${animeStart} → ${animeEnd}`
    : (animeStart ?? animeEnd ?? '')

/**
 * @param publication - Catalog facts; `undefined` before the work is ingested
 * @returns Rows in display order, unknown values left out
 */
export const buildPublicationRows = (
  publication: MangaPublicationRow | undefined
): InfoRow[] => {
  if (!publication) return []
  const rows: InfoRow[] = [
    { label: 'Latest chapter', value: latestChapter(publication) },
    { label: 'Publisher', value: publishersOf(publication, 'Original') },
    { label: 'English', value: publishersOf(publication, 'English') },
    { label: 'Anime covers', value: animeRange(publication) },
  ]
  return rows.filter(({ value }) => value !== '')
}
