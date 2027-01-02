/**
 * Queue mode handlers: shuffle, repeat and history restore.
 *
 * @module domains/player/services/queue/modes
 */
import { HISTORY_CAP } from '@player/constants'
import type { MediaItem, QueueState, RepeatMode } from '@player/types'
import { seededShuffle } from '@player/utils/seeded-shuffle'
import { isInAutoRow } from './context'
import { appendHistory, getCurrentUid, mergeItems, pruneItems } from './helpers'

/**
 * Turns shuffle on (seeded permutation, current item pinned at the head) or
 * off (back to `order`, cursor on the current item).
 */
export const setShuffle = (
  state: QueueState,
  enabled: boolean,
  seed: number
): QueueState => {
  const current = getCurrentUid(state)
  // The automatic row keeps its order: only the viewer's is shuffled.
  const inOrder = state.order.filter(
    (uid) => uid !== current && isInAutoRow(state.items[uid])
  )
  const free = state.order.filter((uid) => !inOrder.includes(uid))
  const playOrder = enabled
    ? [...seededShuffle(free, seed, current), ...inOrder]
    : [...state.order]
  return {
    ...state,
    shuffle: { enabled, seed },
    playOrder,
    cursor: current === undefined ? -1 : playOrder.indexOf(current),
  }
}

/** Sets the repeat mode. */
export const setRepeat = (state: QueueState, mode: RepeatMode): QueueState =>
  state.repeat === mode ? state : { ...state, repeat: mode }

/** Replaces the history with `entries` (oldest first, capped). */
export const restoreHistory = (
  state: QueueState,
  entries: readonly MediaItem[]
): QueueState => {
  const kept = entries.slice(-HISTORY_CAP)
  return pruneItems({
    ...state,
    items: mergeItems(state, kept),
    history: kept.reduce<string[]>(
      (history, item) => appendHistory(history, item.uid),
      []
    ),
  })
}
