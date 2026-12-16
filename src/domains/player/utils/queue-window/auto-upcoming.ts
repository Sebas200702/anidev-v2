/**
 * Counts of the auto-queued items ahead of the current one.
 *
 * @module domains/player/utils/queue-window/auto-upcoming
 * @remarks
 * The auto-queue is paged: a page is queued on arrival and the next one when
 * the auto items still waiting drop to {@link QUEUE_LOW_WATER}. Pure.
 */
import { getContextKey } from '@player/services/queue'
import type { MediaItem, QueueState } from '@player/types'
import { QUEUE_LOW_WATER } from './constants'

/**
 * @returns How many upcoming items of `current`'s context were queued by the
 * player itself (`origin: 'auto'`); `0` without a current item
 */
export const countAutoUpcoming = (
  queue: Pick<QueueState, 'items' | 'playOrder' | 'cursor'>,
  current: MediaItem | undefined
): number => {
  if (!current) return 0
  const key = getContextKey(current)
  let total = 0
  for (let index = queue.cursor + 1; index < queue.playOrder.length; index++) {
    const item = queue.items[queue.playOrder[index] as string]
    if (item?.origin === 'auto' && getContextKey(item) === key) total++
  }
  return total
}

/** The next page is due when few auto items are left. */
export const isTopUpDue = (autoUpcoming: number): boolean =>
  autoUpcoming <= QUEUE_LOW_WATER
