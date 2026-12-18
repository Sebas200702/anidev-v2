/**
 * "Add to queue" action of the cards, heros, rows and picker.
 *
 * @module domains/player/commands/add-to-queue
 * @remarks
 * Appends items to the end of the queue with one `enqueueMany`. The reducer
 * skips resources that are already queued (and turns an auto-queued one into
 * a user item) unless the viewer allows repeats, so the caller only learns how
 * many were added.
 */
import type { MediaItem } from '@player/types'
import { playerStore } from '@player/stores/use-player-store/store'
import { dispatch } from './dispatch'

/**
 * Queues `items` at the end.
 *
 * @returns How many of them were not queued yet
 */
export const addToQueue = (items: readonly MediaItem[]): number => {
  if (items.length === 0) return 0
  const { queue, prefs } = playerStore.getState()
  const known = new Set(queue.order.map((uid) => queue.items[uid]?.resourceId))
  const fresh = new Set(
    items.map((item) => item.resourceId).filter((id) => !known.has(id))
  )
  const added = prefs.queue.allowRepeats ? items.length : fresh.size
  if (prefs.queue.addAs === 'next' && queue.order.length > 0) {
    // Each one goes right after the current item, so the first is sent last.
    for (const item of items.toReversed()) dispatch({ type: 'playNext', item })
  } else dispatch({ type: 'enqueueMany', items: [...items] })
  return added
}
