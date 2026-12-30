/**
 * Labels of the manga chapter list.
 *
 * @module domains/player/components/MangaChapterList/constants
 */
import type { ChapterRowState } from './chapter-rows'

/** State tag shown at the right of a row; unread rows show none. */
export const STATE_LABELS: Record<ChapterRowState, string> = {
  read: 'Read',
  current: 'Reading::now',
  unread: '',
}
