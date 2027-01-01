/**
 * Queue editing handlers: enqueue, playNext, playNow, remove, move, clear.
 *
 * @module domains/player/services/queue/editing
 * @remarks
 * Handlers return the same state object when the command changes nothing, so
 * the router does not bump the revision for no-ops. A uid already queued is
 * never added twice.
 */
import type { MediaItem, QueueState } from '@player/types'
import {
  clamp,
  createQueueState,
  getCurrentUid,
  insertAt,
  mergeItems,
  moveInList,
  pruneItems,
} from './helpers'
import { dropOutrunChapters, purgeStaleContext } from './context'
import { enqueue, findQueuedUid } from './enqueue'
import { asRepeat } from './repeats'
import { jumpTo } from './navigation'

export { enqueue, enqueueMany } from './enqueue'

/**
 * Inserts `item` right after the current one; ignored when already queued
 * unless repeats are allowed.
 */
export const playNext = (
  state: QueueState,
  item: MediaItem,
  allowRepeats = false
): QueueState => {
  if (allowRepeats) return insertAfterCurrent(state, asRepeat(state, item))
  if (findQueuedUid(state, item)) return state
  return insertAfterCurrent(state, item)
}

const insertAfterCurrent = (state: QueueState, item: MediaItem): QueueState => {
  const current = getCurrentUid(state)
  if (current === undefined) return enqueue(state, item)
  return {
    ...state,
    items: mergeItems(state, [item]),
    order: insertAt(state.order, state.order.indexOf(current) + 1, item.uid),
    playOrder: insertAt(state.playOrder, state.cursor + 1, item.uid),
  }
}

const startInserted = (state: QueueState, uid: string): QueueState =>
  getCurrentUid(state) === uid ? state : jumpTo(state, uid)

/**
 * Inserts `item` after the current one and starts it; jumps if queued. A
 * change of context drops the old one (see {@link purgeStaleContext}), and a
 * jump to an unqueued chapter what followed the last one.
 */
export const playNow = (state: QueueState, item: MediaItem): QueueState => {
  const previousUid = getCurrentUid(state)
  const queuedUid = findQueuedUid(state, item)
  const started = queuedUid
    ? jumpTo(state, queuedUid)
    : dropOutrunChapters(startInserted(playNext(state, item), item.uid))
  return purgeStaleContext(started, previousUid)
}

/** Removes `uid` from the queue (the history keeps its own reference). */
export const remove = (state: QueueState, uid: string): QueueState => {
  const index = state.playOrder.indexOf(uid)
  if (index < 0) return state
  const playOrder = state.playOrder.filter((entry) => entry !== uid)
  const shift = index < state.cursor ? 1 : 0
  return pruneItems({
    ...state,
    order: state.order.filter((entry) => entry !== uid),
    playOrder,
    cursor:
      playOrder.length === 0
        ? -1
        : Math.min(state.cursor - shift, playOrder.length - 1),
  })
}

/**
 * Moves `uid` to `toIndex`. Linear queues reorder `order`; shuffled queues
 * only reorder `playOrder` after the cursor, leaving `order` untouched.
 */
export const move = (
  state: QueueState,
  uid: string,
  toIndex: number
): QueueState => {
  if (!state.shuffle.enabled) {
    const from = state.order.indexOf(uid)
    const to = clamp(toIndex, 0, state.order.length - 1)
    if (from < 0 || from === to) return state
    const order = moveInList(state.order, from, to)
    const current = getCurrentUid(state)
    return {
      ...state,
      order,
      playOrder: order,
      cursor: current === undefined ? -1 : order.indexOf(current),
    }
  }
  const from = state.playOrder.indexOf(uid)
  if (from <= state.cursor) return state
  const to = clamp(toIndex, state.cursor + 1, state.playOrder.length - 1)
  if (from === to) return state
  return { ...state, playOrder: moveInList(state.playOrder, from, to) }
}

/** Empties the queue and history, keeping shuffle and repeat settings. */
export const clear = (state: QueueState): QueueState =>
  state.order.length === 0 && state.history.length === 0
    ? state
    : {
        ...createQueueState(),
        shuffle: state.shuffle,
        repeat: state.repeat,
        revision: state.revision,
        restartNonce: state.restartNonce,
      }
