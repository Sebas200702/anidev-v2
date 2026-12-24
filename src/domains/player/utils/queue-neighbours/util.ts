/**
 * Items the Previous and Next buttons of a queue lead to.
 *
 * @module domains/player/utils/queue-neighbours/util
 */
import type { MediaItem, QueueState } from '@player/types'

/** Neighbours of the current item; a missing side leads nowhere. */
export interface QueueNeighbours {
  previous?: MediaItem
  next?: MediaItem
}

/**
 * Mirrors the `previous` and `next` commands: back is the last item played,
 * forward is the next one in play order, or the first one under repeat all.
 */
export const getQueueNeighbours = (queue: QueueState): QueueNeighbours => {
  const { items, playOrder, cursor, history, repeat } = queue
  if (playOrder[cursor] === undefined) return {}
  const wrapped =
    repeat === 'all' && playOrder.length > 1 ? playOrder[0] : undefined
  const next = playOrder[cursor + 1] ?? wrapped
  const previous = history.at(-1)
  return {
    previous: previous === undefined ? undefined : items[previous],
    next: next === undefined ? undefined : items[next],
  }
}
