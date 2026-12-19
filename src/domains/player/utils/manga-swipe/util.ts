/**
 * Swipe-to-turn decision of the paged manga reader.
 *
 * @module domains/player/utils/manga-swipe/util
 */
import type { ReadingDirection } from '@player/engines/manga/types'

/** Horizontal travel that turns the page, in px. */
export const SWIPE_TURN_PX = 50

/** How much longer than the vertical travel the horizontal one must be. */
export const SWIPE_DOMINANCE = 1.5

/** Page turn a swipe asks for. */
export type SwipeTurn = 'next' | 'previous'

/**
 * Maps a finished touch swipe to a page turn.
 *
 * @param deltaX - Horizontal travel (end minus start), px
 * @param deltaY - Vertical travel (end minus start), px
 * @param direction - Reading direction; RTL flips the turn, vertical never turns
 * @returns `null` for short or vertical-dominant movement
 */
export const resolveSwipe = (
  deltaX: number,
  deltaY: number,
  direction: ReadingDirection
): SwipeTurn | null => {
  if (direction === 'vertical') return null
  if (Math.abs(deltaX) < SWIPE_TURN_PX) return null
  if (Math.abs(deltaX) < Math.abs(deltaY) * SWIPE_DOMINANCE) return null
  const isLeft = deltaX < 0
  return isLeft === (direction === 'ltr') ? 'next' : 'previous'
}
