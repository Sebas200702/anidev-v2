/**
 * Puts removed entries back where they were, around what changed since.
 *
 * @module domains/player/services/queue-restore/service
 * @remarks
 * Pure. An entry goes after the nearest of its old predecessors that is still
 * queued, never behind the item playing now; entries added since stay. It is
 * not a queue command: only one's own queue is restored.
 */
import {
  findQueuedUid,
  getCurrentUid,
  insertAt,
  mergeItems,
} from '@player/services/queue'
import type { QueueState } from '@player/types'
import type { RemovedEntry } from './types'

/** Records where `uids` sit, in play order. */
export const captureEntries = (
  queue: QueueState,
  uids: readonly string[]
): RemovedEntry[] =>
  queue.playOrder.flatMap((uid, playAt) => {
    const item = queue.items[uid]
    if (!item || !uids.includes(uid)) return []
    return [
      {
        item,
        orderBefore: queue.order.slice(0, queue.order.indexOf(uid)),
        playBefore: queue.playOrder.slice(0, playAt),
      },
    ]
  })

const insertAfter = (
  list: readonly string[],
  before: readonly string[],
  uid: string,
  floor: number
): string[] => {
  const anchor = before.findLast((entry) => list.includes(entry))
  const at = anchor === undefined ? 0 : list.indexOf(anchor) + 1
  return insertAt(list, Math.max(at, floor), uid)
}

/** @returns The same state when everything is already queued again */
export const restoreEntries = (
  queue: QueueState,
  entries: readonly RemovedEntry[],
  allowRepeats: boolean
): QueueState => {
  let next = queue
  for (const { item, orderBefore, playBefore } of entries) {
    const isBack = allowRepeats
      ? next.order.includes(item.uid)
      : findQueuedUid(next, item) !== undefined
    if (isBack) continue
    const current = getCurrentUid(next)
    const playOrder = insertAfter(
      next.playOrder,
      playBefore,
      item.uid,
      next.cursor + 1
    )
    next = {
      ...next,
      items: mergeItems(next, [item]),
      order: next.shuffle.enabled
        ? insertAfter(next.order, orderBefore, item.uid, 0)
        : playOrder,
      playOrder,
      cursor: current === undefined ? 0 : playOrder.indexOf(current),
    }
  }
  return next === queue ? queue : { ...next, revision: queue.revision + 1 }
}
