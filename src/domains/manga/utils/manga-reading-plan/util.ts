/**
 * Where to start reading and which chapters follow.
 *
 * @module domains/manga/utils/manga-reading-plan/util
 * @remarks
 * The list arrives newest first, but nothing here relies on it: reading order is by chapter number. Progress only stores the
 * page per chapter, with no timestamp, so "continue" means the furthest
 * chapter that has a saved page.
 */
import { PROGRESS_KEY_PREFIX } from './constants'

interface ChapterRef {
  /** Stored id, or a numbered one (`n12`) for a catalog chapter. */
  id: number | string
  number: number
}

/** Outcome of {@link pickStartChapter}. */
export type StartChoice<T extends ChapterRef> =
  | { kind: 'start'; chapter: T | undefined }
  | { kind: 'continue'; chapter: T; page: number }

const byReadingOrder = <T extends ChapterRef>(a: T, b: T): number =>
  a.number - b.number || Number(a.id) - Number(b.id) || 0

/**
 * The first chapter to read: the lowest finite number, ties by lowest id.
 * Independent of the list order; chapters without a finite number only
 * count when nothing else exists.
 */
export const pickFirstChapter = <T extends ChapterRef>(
  chapters: readonly T[]
): T | undefined => {
  const numbered = chapters.filter(({ number }) => Number.isFinite(number))
  const pool = numbered.length > 0 ? numbered : [...chapters]
  return pool.toSorted(byReadingOrder)[0]
}

/** Chooses the chapter the primary action opens. */
export const pickStartChapter = <T extends ChapterRef>(
  chapters: readonly T[],
  progress: ReadonlyMap<number | string, number>
): StartChoice<T> => {
  const read = chapters
    .filter(
      ({ id, number }) => Number.isFinite(number) && (progress.get(id) ?? 0) > 0
    )
    .toSorted((a, b) => byReadingOrder(b, a))[0]
  if (read) {
    return { kind: 'continue', chapter: read, page: progress.get(read.id) ?? 0 }
  }
  return { kind: 'start', chapter: pickFirstChapter(chapters) }
}

/** Up to `limit` chapters after `fromId`, in reading order (oldest first). */
export const getFollowingChapters = <T extends ChapterRef>(
  chapters: readonly T[],
  fromId: number | string,
  limit: number
): T[] => {
  const ordered = chapters
    .filter(({ number }) => Number.isFinite(number))
    .toSorted(byReadingOrder)
  const index = ordered.findIndex(({ id }) => id === fromId)
  if (index < 0) return []
  return ordered.slice(index + 1, index + 1 + limit)
}

/**
 * Saved pages (by chapter id) of one manga from raw storage entries.
 * `prefix` is the key prefix of the account whose progress is wanted.
 */
export const collectProgress = (
  entries: Iterable<readonly [string, string | null]>,
  malId: number,
  prefix: string = PROGRESS_KEY_PREFIX
): Map<number, number> => {
  const progress = new Map<number, number>()
  for (const [key, value] of entries) {
    if (!key.startsWith(prefix)) continue
    const [, mangaId, chapterId] = key.slice(prefix.length).split(':')
    const page = Number(value)
    if (mangaId !== String(malId) || !Number.isInteger(page)) continue
    if (page < 0 || value === null || value === '') continue
    progress.set(Number(chapterId), page)
  }
  return progress
}
