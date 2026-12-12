/**
 * Chapter matching used when the reader switches language.
 *
 * @module domains/player/engines/manga/language/util
 */
import type { MangaChapterInfo } from '@player/manga-sources'

/** The chapter with the same number in another language's list, if any. */
export const findSameNumber = (
  chapters: readonly MangaChapterInfo[],
  number: number
): MangaChapterInfo | null =>
  chapters.find((chapter) => chapter.number === number) ?? null
