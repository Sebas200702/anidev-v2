/**
 * Where things go around what a player lined up by itself.
 *
 * @module domains/party/utils/line-up
 */
import type { PartyQueueItem } from '@party/schemas'
import type { QueueState } from './apply-queue'

export const indexOfCurrent = (
  queue: QueueState,
  currentUid: string | null
): number => (currentUid === null ? -1 : queue.order.indexOf(currentUid))

/**
 * Putting something else on ends what a player had lined up behind the last
 * thing; what people chose stays.
 */
export const withoutLeftovers = (
  queue: QueueState,
  currentUid: string | null
): QueueState => {
  const isKept = (uid: string) =>
    uid === currentUid || queue.items[uid]?.origin !== 'auto'
  const order = queue.order.filter(isKept)
  return {
    items: Object.fromEntries(order.map((uid) => [uid, queue.items[uid]])),
    order,
  }
}

/** The end of the line: ahead of what a player lined up, for what people add. */
export const endFor = (
  queue: QueueState,
  added: readonly PartyQueueItem[],
  currentUid: string | null
): number => {
  const { order, items } = queue
  if (added.every(({ origin }) => origin === 'auto')) return order.length
  const isLinedUp = (uid: string) =>
    uid !== currentUid && items[uid]?.origin === 'auto'
  const ahead = indexOfCurrent(queue, currentUid) + 1
  const first = order.findIndex((uid, at) => at >= ahead && isLinedUp(uid))
  return first === -1 ? order.length : first
}
