/**
 * Queue mode handlers: shuffle, repeat and history restore.
 *
 * @module domains/player/services/queue/modes
 */
import { HISTORY_CAP } from '@player/constants'
import type { MediaItem, QueueState, RepeatMode } from '@player/types'
import { seededShuffle } from '@player/utils/seeded-shuffle'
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
  const playOrder = enabled
    ? seededShuffle(state.order, seed, current)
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
