/**
 * Neighbour lookup in a language's chapter list.
 *
 * @module domains/player/services/manga-session/chapters
 */
import type { MangaChapterInfo } from '@player/manga-sources'

/** Chapter list context of the chapter being read. */
export interface ChapterContext {
  number: number | null
  previous: MangaChapterInfo | null
  next: MangaChapterInfo | null
}

/** Finds the chapter and the ones around it (list ordered by number). */
export const findChapterContext = (
  chapters: readonly MangaChapterInfo[],
  chapterId: string
): ChapterContext => {
  const index = chapters.findIndex((chapter) => chapter.chapterId === chapterId)
  if (index === -1) return { number: null, previous: null, next: null }
  return {
    number: chapters[index]?.number ?? null,
    previous: chapters[index - 1] ?? null,
    next: chapters[index + 1] ?? null,
  }
}
