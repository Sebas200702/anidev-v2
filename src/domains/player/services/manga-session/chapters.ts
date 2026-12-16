/**
 * Neighbour lookup in a language's chapter list.
 *
 * @module domains/player/services/manga-session/chapters
 */
import { parseChapterId } from '@manga/utils/manga-chapter-id'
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
  const parsed = parseChapterId(chapterId)
  if (index === -1 && parsed?.kind === 'numbered') {
    // No source has it: its neighbours are still one step away.
    const { number } = parsed
    return {
      number,
      previous: chapters.findLast((entry) => entry.number < number) ?? null,
      next: chapters.find((entry) => entry.number > number) ?? null,
    }
  }
  if (index === -1) return { number: null, previous: null, next: null }
  return {
    number: chapters[index]?.number ?? null,
    previous: chapters[index - 1] ?? null,
    next: chapters[index + 1] ?? null,
  }
}
