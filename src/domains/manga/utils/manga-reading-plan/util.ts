/**
 * Where to start reading and which chapters follow.
 *
 * @module domains/manga/utils/manga-reading-plan/util
 * @remarks
 * Chapters arrive newest first (the list order). Progress only stores the
 * page per chapter, with no timestamp, so "continue" means the furthest
 * chapter that has a saved page.
 */
import { PROGRESS_KEY_PREFIX } from './constants'

interface ChapterRef {
  id: number
  number: number
}

/** Outcome of {@link pickStartChapter}. */
export type StartChoice<T extends ChapterRef> =
  | { kind: 'start'; chapter: T | undefined }
  | { kind: 'continue'; chapter: T; page: number }

/** Chooses the chapter the primary action opens. */
export const pickStartChapter = <T extends ChapterRef>(
  chapters: readonly T[],
  progress: ReadonlyMap<number, number>
): StartChoice<T> => {
  const read = chapters
    .filter(({ id }) => (progress.get(id) ?? 0) > 0)
    .sort((a, b) => b.number - a.number)[0]
  if (read) {
    return { kind: 'continue', chapter: read, page: progress.get(read.id) ?? 0 }
  }
  return { kind: 'start', chapter: chapters.at(-1) }
}

/** Up to `limit` chapters after `fromId`, in reading order (oldest first). */
export const getFollowingChapters = <T extends ChapterRef>(
  chapters: readonly T[],
  fromId: number,
  limit: number
): T[] => {
  const index = chapters.findIndex(({ id }) => id === fromId)
  if (index <= 0) return []
  return chapters.slice(Math.max(0, index - limit), index).reverse()
}

/** Saved pages (by chapter id) of one manga from raw storage entries. */
export const collectProgress = (
  entries: Iterable<readonly [string, string | null]>,
  malId: number
): Map<number, number> => {
  const progress = new Map<number, number>()
  for (const [key, value] of entries) {
    if (!key.startsWith(PROGRESS_KEY_PREFIX)) continue
    const [, mangaId, chapterId] = key
      .slice(PROGRESS_KEY_PREFIX.length)
      .split(':')
    const page = Number(value)
    if (mangaId !== String(malId) || !Number.isInteger(page)) continue
    if (page < 0 || value === null || value === '') continue
    progress.set(Number(chapterId), page)
  }
  return progress
}
