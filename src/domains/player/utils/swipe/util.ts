/**
 * Swipe classification for the mobile bottom bar.
 *
 * @module domains/player/utils/swipe/util
 */
import { SWIPE_THRESHOLD_PX } from '@player/constants'

/** What a swipe on the bar asks for. */
export type SwipeAction = 'close' | 'expand'

/**
 * Classifies a touch movement.
 *
 * @returns `close` for a long downward swipe, `expand` for an upward one,
 * `undefined` for short or mostly horizontal movements
 */
export const getSwipeAction = (
  deltaX: number,
  deltaY: number
): SwipeAction | undefined => {
  if (Math.abs(deltaY) < SWIPE_THRESHOLD_PX) return undefined
  if (Math.abs(deltaX) > Math.abs(deltaY)) return undefined
  return deltaY > 0 ? 'close' : 'expand'
}
