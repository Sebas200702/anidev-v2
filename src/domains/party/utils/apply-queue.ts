/**
 * Pure transitions of the room queue.
 *
 * @module domains/party/utils/apply-queue
 * @remarks
 * The queue is `items` + `order`; the current item is owned by the playback
 * state and passed in, so removing or navigating can move it. Every function
 * returns new state and never mutates its input. A command that does not fit the
 * queue throws `PARTY_QUEUE_INVALID` before anything is stored.
 */
import { MAX_QUEUE_ITEMS } from '@party/constants'
import { partyQueueInvalid } from '@party/errors'
import type { PartyQueueCommand, PartyQueueItem } from '@party/schemas'
import { endFor, indexOfCurrent, withoutLeftovers } from './line-up'

export interface QueueState {
  items: Record<string, PartyQueueItem>
  order: string[]
}

export interface QueueTransition {
  queue: QueueState
  /** The current item after the command (`null` when there is none). */
  currentUid: string | null
}

export const emptyQueue = (): QueueState => ({ items: {}, order: [] })

const enqueue = (
  before: QueueState,
  command: Extract<PartyQueueCommand, { type: 'enqueue' }>,
  currentUid: string | null
): QueueTransition => {
  const { items, position } = command.payload
  const queue =
    position === 'now' ? withoutLeftovers(before, currentUid) : before
  const uids = items.map((item) => item.uid)
  if (new Set(uids).size !== uids.length) {
    throw partyQueueInvalid('Duplicate uid in the command')
  }
  if (uids.some((uid) => uid in queue.items)) {
    throw partyQueueInvalid('Item already in the queue')
  }
  if (queue.order.length + uids.length > MAX_QUEUE_ITEMS) {
    throw partyQueueInvalid('Queue is full')
  }

  const isAhead = position === 'next' || position === 'now'
  const at = isAhead
    ? indexOfCurrent(queue, currentUid) + 1
    : endFor(queue, items, currentUid)
  return {
    queue: {
      items: {
        ...queue.items,
        ...Object.fromEntries(items.map((item) => [item.uid, item])),
      },
      order: [...queue.order.slice(0, at), ...uids, ...queue.order.slice(at)],
    },
    currentUid,
  }
}

const remove = (
  queue: QueueState,
  uid: string,
  currentUid: string | null
): QueueTransition => {
  const index = queue.order.indexOf(uid)
  if (index === -1) throw partyQueueInvalid('Unknown queue item')

  const { [uid]: _removed, ...items } = queue.items
  const order = queue.order.filter((entry) => entry !== uid)
  return {
    queue: { items, order },
    currentUid: uid === currentUid ? (order[index] ?? null) : currentUid,
  }
}

const move = (
  queue: QueueState,
  uid: string,
  toIndex: number,
  currentUid: string | null
): QueueTransition => {
  if (!(uid in queue.items)) throw partyQueueInvalid('Unknown queue item')
  if (toIndex >= queue.order.length) {
    throw partyQueueInvalid('Index outside the queue')
  }
  const order = queue.order.filter((entry) => entry !== uid)
  order.splice(toIndex, 0, uid)
  return { queue: { ...queue, order }, currentUid }
}

const navigate = (
  queue: QueueState,
  direction: 'next' | 'previous',
  currentUid: string | null
): QueueTransition => {
  if (queue.order.length === 0) throw partyQueueInvalid('Queue is empty')
  const index = indexOfCurrent(queue, currentUid)
  if (index === -1) return { queue, currentUid: queue.order[0] ?? null }
  const target =
    direction === 'next'
      ? queue.order[index + 1]
      : queue.order[Math.max(index - 1, 0)]
  return { queue, currentUid: target ?? null }
}

/** Empties the queue but keeps what is playing: clearing is not skipping. */
const clear = (
  queue: QueueState,
  currentUid: string | null
): QueueTransition => {
  const current = currentUid === null ? undefined : queue.items[currentUid]
  if (!current) return { queue: emptyQueue(), currentUid: null }
  return {
    queue: { items: { [current.uid]: current }, order: [current.uid] },
    currentUid,
  }
}

/** The queue and current item after `command`. @throws DomainError `PARTY_QUEUE_INVALID` */
export const applyQueueCommand = (
  queue: QueueState,
  command: PartyQueueCommand,
  currentUid: string | null
): QueueTransition => {
  switch (command.type) {
    case 'enqueue':
      return enqueue(queue, command, currentUid)
    case 'remove':
      return remove(queue, command.payload.uid, currentUid)
    case 'move':
      return move(
        queue,
        command.payload.uid,
        command.payload.toIndex,
        currentUid
      )
    case 'clear':
      return clear(queue, currentUid)
    case 'next':
    case 'previous':
      return navigate(queue, command.type, currentUid)
  }
}
