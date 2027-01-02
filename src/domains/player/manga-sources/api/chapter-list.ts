/**
 * Chapter lists of the reader from the `/api/manga` answer.
 *
 * @module domains/player/manga-sources/api/chapter-list
 */
import type { MangaChapterInfo } from '@player/manga-sources/types'
import type { MangaChaptersState } from './validators'

const byNumber = (a: MangaChapterInfo, b: MangaChapterInfo) =>
  a.number - b.number

/** Readable chapters, oldest first; `[]` without an answer. */
export const toChapterList = (
  state: MangaChaptersState | null
): MangaChapterInfo[] =>
  (state?.chapters ?? [])
    .map((chapter) => ({
      chapterId: String(chapter.id),
      number: chapter.number,
      language: chapter.language,
      title: chapter.title,
      pageCount: chapter.pageCount,
      providers: chapter.providers,
      volume: chapter.volume,
    }))
    .toSorted(byNumber)

/** Readable chapters plus the ones `language` has no source for. */
export const toReadingOrder = (
  state: MangaChaptersState | null,
  language: string
): MangaChapterInfo[] => {
  const readable = toChapterList(state)
  const listed = readable[0]?.language ?? language
  const missing = (state?.missing ?? []).map(
    ({ id, number, title, volume }) => ({
      chapterId: id,
      number,
      language: listed,
      title,
      pageCount: null,
      volume,
    })
  )
  return [...readable, ...missing].toSorted(byNumber)
}
