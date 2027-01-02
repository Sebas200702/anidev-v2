/**
 * Queue enqueue handlers: enqueue and enqueueMany.
 *
 * @module domains/player/services/queue/enqueue
 * @remarks
 * Handlers return the same state object when the command changes nothing. A
 * resource already queued is never added twice.
 */
import type { MediaItem, QueueState } from '@player/types'
import { isInAutoRow } from './context'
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
 * `list` with `uids` before the first upcoming item the player queued by
 * itself: what the viewer asks for goes first.
 */
const insertUids = (
  state: QueueState,
  list: readonly string[],
  uids: readonly string[],
  isAuto: boolean
): string[] => {
  const now = state.playOrder[state.cursor]
  const from = now === undefined ? list.length : list.indexOf(now) + 1
  const found = isAuto
    ? -1
    : list.findIndex((uid, i) => i >= from && isInAutoRow(state.items[uid]))
  const at = found < 0 ? list.length : found
  return [...list.slice(0, at), ...uids, ...list.slice(at)]
}

/**
 * Appends the not-yet-queued `items`, the viewer's ahead of the automatic ones. A resource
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
  const isAuto = fresh.every(isInAutoRow)
  return {
    ...state,
    items: mergeItems(state, [...promoted, ...fresh]),
    order: insertUids(state, state.order, uids, isAuto),
    playOrder: insertUids(state, state.playOrder, uids, isAuto),
    cursor: Math.max(state.cursor, 0),
  }
}

/** Appends one item. */
export const enqueue = (
  state: QueueState,
  item: MediaItem,
  allowRepeats = false
): QueueState => enqueueMany(state, [item], allowRepeats)
