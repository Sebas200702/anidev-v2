/**
 * Pure helpers of the manga chapter list.
 *
 * @module domains/player/components/MangaChapterList/chapter-rows
 */
import { clientText } from '@shared/i18n/translate/client'
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import type { MangaChapterInfo } from '@player/manga-sources'

/** Read state of a row relative to the chapter on screen. */
export type ChapterRowState = 'read' | 'current' | 'unread'

/** One displayable chapter row. */
export interface ChapterRow {
  chapter: MangaChapterInfo
  label: string
  title: string | null
  state: ChapterRowState
  /** No source in the language being read. */
  isMissing: boolean
}

/** Whether the language being read has no source for the chapter (`n12`). */
const isMissing = ({ chapterId }: MangaChapterInfo): boolean =>
  parseChapterId(chapterId)?.kind === 'numbered'

/** Notice of a chapter with no source in its language; none for the others. */
export const missingChapterNotice = (
  chapter: MangaChapterInfo
): string | undefined =>
  isMissing(chapter)
    ? clientText('Chapter {number} is not available in {language}.', {
        number: chapter.number,
        language: chapter.language.toUpperCase(),
      })
    : undefined

const getRowState = (
  chapter: MangaChapterInfo,
  currentChapterId: string,
  currentNumber: number | undefined
): ChapterRowState => {
  if (chapter.chapterId === currentChapterId) return 'current'
  const isBefore = currentNumber !== undefined && chapter.number < currentNumber
  return isBefore ? 'read' : 'unread'
}

/**
 * Rows of the list, ordered newest first, like the manga page's list. Chapters before the current
 * one count as read: the session keeps one page per chapter, not a history.
 */
export const getChapterRows = (
  chapters: readonly MangaChapterInfo[],
  currentChapterId: string
): ChapterRow[] => {
  const sorted = [...chapters].sort((a, b) => b.number - a.number)
  const currentNumber = sorted.find(
    (chapter) => chapter.chapterId === currentChapterId
  )?.number
  return sorted.map((chapter) => ({
    chapter,
    label: clientText('Chapter {number}', { number: chapter.number }),
    title: chapter.title?.trim() || null,
    state: getRowState(chapter, currentChapterId, currentNumber),
    isMissing: isMissing(chapter),
  }))
}

/** Next focused index for a navigation key; `index` when the key is not one. */
export const moveChapterFocus = (
  index: number,
  key: string,
  length: number
): number => {
  if (length === 0) return 0
  if (key === 'ArrowDown') return Math.min(index + 1, length - 1)
  if (key === 'ArrowUp') return Math.max(index - 1, 0)
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  return index
}
