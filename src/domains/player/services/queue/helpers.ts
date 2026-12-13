/**
 * Pure list and state helpers shared by the queue command handlers.
 *
 * @module domains/player/services/queue/helpers
 */
import { HISTORY_CAP } from '@player/constants'
import type { MediaItem, QueueState } from '@player/types'

/** Creates an empty, linear, non-repeating queue at revision 0. */
export const createQueueState = (): QueueState => ({
  items: {},
  order: [],
  playOrder: [],
  shuffle: { enabled: false, seed: 0 },
  repeat: 'off',
  cursor: -1,
  history: [],
  revision: 0,
  restartNonce: 0,
})

/** Uid at the cursor, or `undefined` when the queue is empty. */
export const getCurrentUid = (state: QueueState): string | undefined =>
  state.playOrder[state.cursor]

/** Returns a copy of `list` with `value` inserted at `index`. */
export const insertAt = <T>(
  list: readonly T[],
  index: number,
  value: T
): T[] => [...list.slice(0, index), value, ...list.slice(index)]

/** Returns a copy of `list` with the element at `from` moved to `to`. */
export const moveInList = <T>(
  list: readonly T[],
  from: number,
  to: number
): T[] => {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

/** Clamps `value` into `[min, max]`. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

/** Adds `items` to the lookup table without touching the lists. */
export const mergeItems = (
  state: QueueState,
  items: readonly MediaItem[]
): Record<string, MediaItem> => ({
  ...state.items,
  ...Object.fromEntries(items.map((item) => [item.uid, item])),
})

/** Drops items that are neither queued nor in the history. */
export const pruneItems = (state: QueueState): QueueState => {
  const keep = new Set([...state.order, ...state.history])
  const items = Object.fromEntries(
    Object.entries(state.items).filter(([uid]) => keep.has(uid))
  )
  return { ...state, items }
}

/**
 * Appends `uid` to the history, capped at {@link HISTORY_CAP}.
 *
 * @remarks
 * An item replayed moves to the latest position instead of repeating: rows
 * are keyed by uid, and a repeated one rendered twice (and warned in React).
 */
export const appendHistory = (
  history: readonly string[],
  uid: string
): string[] =>
  [...history.filter((entry) => entry !== uid), uid].slice(-HISTORY_CAP)

/** Pushes the current item (if any) to the history. */
export const archiveCurrent = (state: QueueState): QueueState => {
  const current = getCurrentUid(state)
  if (current === undefined) return state
  return pruneItems({
    ...state,
    history: appendHistory(state.history, current),
  })
}
