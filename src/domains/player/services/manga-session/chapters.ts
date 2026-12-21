/**
 * Neighbour lookup in a language's chapter list.
 *
 * @module domains/player/services/manga-session/chapters
 */
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import type { MangaChapterInfo } from '@player/manga-sources'
import { orderChapters } from '@player/utils/next-chapter'

/** Chapter list context of the chapter being read. */
export interface ChapterContext {
  number: number | null
  previous: MangaChapterInfo | null
  next: MangaChapterInfo | null
}

/**
 * Finds the chapter and the ones around it.
 *
 * @remarks
 * Orders the list like the upcoming-chapters queue does, so the end card and
 * the queue always agree on the next chapter.
 */
export const findChapterContext = (
  list: readonly MangaChapterInfo[],
  chapterId: string
): ChapterContext => {
  const chapters = orderChapters(list)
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

/** Direction of a neighbour lookup. */
type Step = 'next' | 'previous'

/**
 * The neighbour of chapter `number` in another language, for when the
 * language being read has none: the preferred language first, then the rest.
 */
export const findNeighbourElsewhere = async (
  listChapters: (language: string) => Promise<MangaChapterInfo[]>,
  languages: readonly string[],
  number: number,
  step: Step
): Promise<MangaChapterInfo | null> => {
  for (const language of languages) {
    const ordered = orderChapters(await listChapters(language).catch(() => []))
    const found =
      step === 'next'
        ? ordered.find((entry) => entry.number > number)
        : ordered.findLast((entry) => entry.number < number)
    if (found) return found
  }
  return null
}
