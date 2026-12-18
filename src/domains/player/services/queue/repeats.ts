/**
 * Queueing the same title again ("Allow repeats").
 *
 * @module domains/player/services/queue/repeats
 */
import type { MediaItem, QueueState } from '@player/types'
import { mergeItems } from './helpers'

/**
 * `item` under a uid the queue does not use yet, so the same title can be
 * queued again. The revision keeps it the same wherever the command runs.
 */
export const asRepeat = (
  state: QueueState,
  item: MediaItem,
  taken: ReadonlySet<string> = new Set()
): MediaItem => {
  const isTaken = (uid: string) => Boolean(state.items[uid]) || taken.has(uid)
  if (!isTaken(item.uid)) return item
  const next = (count: number) => `${item.uid}~${state.revision}.${count}`
  let count = 1
  while (isTaken(next(count))) count += 1
  return { ...item, uid: next(count) }
}

/** Appends every item, even the ones already queued. */
export const appendRepeats = (
  state: QueueState,
  items: readonly MediaItem[]
): QueueState => {
  const added: MediaItem[] = []
  for (const item of items)
    added.push(asRepeat(state, item, new Set(added.map(({ uid }) => uid))))
  const uids = added.map(({ uid }) => uid)
  return {
    ...state,
    items: mergeItems(state, added),
    order: [...state.order, ...uids],
    playOrder: [...state.playOrder, ...uids],
    cursor: Math.max(state.cursor, 0),
  }
}
