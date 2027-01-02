/**
 * Whether an item that ended goes on to the next one by itself.
 *
 * @module domains/player/services/coordinator/auto-advance
 * @remarks
 * Trailers always go on. The rest follow "Go on to the next" for their kind.
 * An episode or chapter only goes on to something queued, and an episode
 * leaves it to its "next" card while one is on screen. Leaving the viewer's
 * queue for the order of a series waits for them.
 */
import { isEndClaimed } from '@player/services/end-claim'
import { waitsForOrder } from '@player/services/order-prompt'
import type { MediaItem, PlayerPrefs, QueueState } from '@player/types'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'

export const canAdvanceByItself = (
  item: MediaItem,
  prefs: PlayerPrefs,
  queue: QueueState
): boolean => {
  const { kind } = item
  if (kind !== 'episode' && kind !== 'manga' && kind !== 'music')
    return item.transition.autoAdvance
  if (!prefs.queue.autoNext.includes(kind)) return false
  if (waitsForOrder(item, queue)) return false
  if (kind === 'music') return item.transition.autoAdvance
  if (kind === 'episode' && isEndClaimed()) return false
  return getQueueNeighbours(queue).next !== undefined
}
