/**
 * "Add to queue" action of the cards, heros, rows and picker.
 *
 * @module domains/player/commands/add-to-queue
 * @remarks
 * Appends items to the end of the queue with one `enqueueMany`. The reducer
 * skips resources that are already queued (and turns an auto-queued one into
 * a user item), so the caller only learns how many were new.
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
  const { queue } = playerStore.getState()
  const known = new Set(queue.order.map((uid) => queue.items[uid]?.resourceId))
  const fresh = new Set(
    items.map((item) => item.resourceId).filter((id) => !known.has(id))
  )
  dispatch({ type: 'enqueueMany', items: [...items] })
  return fresh.size
}
