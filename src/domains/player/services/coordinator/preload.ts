/**
 * Pure preload helpers of the coordinator.
 *
 * @module domains/player/services/coordinator/preload
 */
import {
  PRELOAD_LEAD_SECONDS,
  PRELOAD_MIN_WINDOW_SECONDS,
} from '@player/constants'
import type { QueueState } from '@player/types'

/**
 * Whether the next item should be warmed now.
 *
 * @remarks
 * True when the remaining time is under `max(crossfade + 10 s, 20 s)`.
 * Unknown durations never preload.
 */
export const shouldPreload = (
  position: number,
  duration: number,
  crossfadeSeconds: number
): boolean => {
  if (!Number.isFinite(duration) || duration <= 0) return false
  const window = Math.max(
    crossfadeSeconds + PRELOAD_LEAD_SECONDS,
    PRELOAD_MIN_WINDOW_SECONDS
  )
  return duration - position < window
}

/**
 * Uid that "next" would play after the current item, without applying it.
 *
 * @returns `undefined` at the end of a non-repeating queue or under repeat one
 */
export const getNextUid = (queue: QueueState): string | undefined => {
  if (queue.repeat === 'one' || queue.playOrder.length < 2) return undefined
  const upcoming = queue.playOrder[queue.cursor + 1]
  if (upcoming !== undefined) return upcoming
  return queue.repeat === 'all' ? queue.playOrder[0] : undefined
}
