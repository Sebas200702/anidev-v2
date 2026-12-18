/**
 * Queue enqueue handlers: enqueue and enqueueMany.
 *
 * @module domains/player/services/queue/enqueue
 * @remarks
 * Handlers return the same state object when the command changes nothing. A
 * resource already queued is never added twice.
 */
import type { MediaItem, QueueState } from '@player/types'
import { mergeItems } from './helpers'
import { appendRepeats } from './repeats'

/** Uid of the queued item that plays the same resource as `item`. */
export const findQueuedUid = (
  state: QueueState,
  item: MediaItem
): string | undefined =>
  state.order.find(
    (uid) =>
      uid === item.uid || state.items[uid]?.resourceId === item.resourceId
  )

/** Splits `items` into queued ones to promote to user and new ones to add. */
const splitItems = (state: QueueState, items: readonly MediaItem[]) => {
  const promoted: MediaItem[] = []
  const fresh: MediaItem[] = []
  for (const item of items) {
    const queuedUid = findQueuedUid(state, item)
    const queued = queuedUid ? state.items[queuedUid] : undefined
    if (queued) {
      if (queued.origin === 'auto' && item.origin !== 'auto')
        promoted.push({ ...queued, origin: 'user' })
    } else if (!fresh.some((entry) => entry.resourceId === item.resourceId)) {
      fresh.push(item)
    }
  }
  return { promoted, fresh }
}

/**
 * Appends the not-yet-queued `items` at the end of both orders. A resource
 * already queued is never added twice; when it was queued by the player
 * (auto) and the caller asks for it explicitly, it becomes a user item.
 */
export const enqueueMany = (
  state: QueueState,
  items: readonly MediaItem[],
  allowRepeats = false
): QueueState => {
  if (allowRepeats && items.length > 0) return appendRepeats(state, items)
  const { promoted, fresh } = splitItems(state, items)
  if (fresh.length === 0 && promoted.length === 0) return state
  const uids = fresh.map((item) => item.uid)
  return {
    ...state,
    items: mergeItems(state, [...promoted, ...fresh]),
    order: [...state.order, ...uids],
    playOrder: [...state.playOrder, ...uids],
    cursor: Math.max(state.cursor, 0),
  }
}

/** Appends one item. */
export const enqueue = (
  state: QueueState,
  item: MediaItem,
  allowRepeats = false
): QueueState => enqueueMany(state, [item], allowRepeats)
