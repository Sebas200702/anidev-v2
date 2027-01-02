/**
 * Upcoming-chapters queue rule.
 *
 * @module domains/player/utils/next-chapter/util
 * @remarks
 * While a chapter plays, the next chapters of the same manga (in reading
 * order, same language, only the ones the source lists) are queued after it,
 * so the queue column and drawer show what comes next. The rule is pure.
 */
import type { MangaChapterInfo } from '@player/manga-sources'
import type { MangaItem, MediaItem } from '@player/types'
import { createMangaItem } from '@player/utils/manga-item'
import { NEXT_CHAPTERS_LIMIT } from './constants'

/** Inputs of {@link pickNextChaptersToEnqueue}. */
export interface NextChaptersInput {
  current: MediaItem | undefined
  /** Chapters of the current manga and language, in any order. */
  chapters: readonly MangaChapterInfo[]
  /** `resourceId` of every item already in the queue. */
  queuedResourceIds: readonly string[]
  /** Manga (`mangaId`) of the page the chapter list comes from. */
  pageMangaId?: string
  limit?: number
}

/** Chapters of one list in reading order, without repeated ids. */
export const orderChapters = (
  chapters: readonly MangaChapterInfo[]
): MangaChapterInfo[] =>
  chapters
    .filter(
      (chapter, at, all) =>
        all.findIndex((other) => other.chapterId === chapter.chapterId) === at
    )
    .toSorted((a, b) => a.number - b.number)

/**
 * @returns The chapter items to enqueue, in reading order; empty when the
 * current item is not a chapter, belongs to another manga than the page, is
 * missing from the list, or has no chapter after it
 */
export const pickNextChaptersToEnqueue = ({
  current,
  chapters,
  queuedResourceIds,
  pageMangaId,
  limit = NEXT_CHAPTERS_LIMIT,
}: NextChaptersInput): MangaItem[] => {
  if (current?.kind !== 'manga') return []
  const { mangaId, chapterId, language, mangaType } = current.payload
  if (pageMangaId !== undefined && pageMangaId !== mangaId) return []
  const readable = orderChapters(
    chapters.filter((chapter) => chapter.language === language)
  )
  const position = readable.findIndex((entry) => entry.chapterId === chapterId)
  if (position === -1) return []
  const queued = new Set(queuedResourceIds)
  return readable
    .slice(position + 1)
    .map((chapter) =>
      createMangaItem({
        malId: Number(mangaId),
        chapterId: chapter.chapterId,
        chapterNumber: chapter.number,
        language: chapter.language,
        title: current.title,
        artworkUrl: current.artworkUrl,
        volume: chapter.volume,
        mangaType,
      })
    )
    .filter((item) => !queued.has(item.resourceId))
    .slice(0, limit)
}
