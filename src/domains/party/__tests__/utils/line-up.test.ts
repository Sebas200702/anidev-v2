/**
 * What a player lines up by itself, next to what people add.
 *
 * @module domains/party/__tests__/utils/line-up.test
 */
import type { PartyMediaItem } from '@party/schemas'
import { type QueueState, applyQueueCommand } from '@party/utils/apply-queue'
import { describe, expect, it } from 'vitest'

const item = (uid: string): PartyMediaItem => ({
  uid,
  kind: 'music',
  resourceId: `music:${uid}`,
  title: uid,
  payload: {},
  // Names in capitals were lined up, not chosen.
  ...(uid === uid.toUpperCase() && { origin: 'auto' as const }),
})
const queueOf = (uids: string): QueueState => ({
  items: Object.fromEntries([...uids].map((uid) => [uid, item(uid)])),
  order: [...uids],
})
const add = (queue: string, uids: string, position?: string, current = 'a') =>
  applyQueueCommand(
    queueOf(queue),
    {
      id: 'c',
      baseRevision: 0,
      type: 'enqueue',
      payload: { items: [...uids].map(item), position },
    } as never,
    current
  ).queue.order.join('')

describe('what a player lines up', () => {
  it('goes behind everything', () => {
    expect(add('abB', 'C')).toBe('abBC')
  })

  it('lets what people add go first', () => {
    expect(add('abBC', 'x')).toBe('abxBC')
    expect(add('aBC', 'x')).toBe('axBC')
  })

  it('does not count what is on or already played', () => {
    expect(add('BC', 'x', undefined, 'C')).toBe('BCx')
  })

  it('goes away when something else is put on; what people chose stays', () => {
    expect(add('abBC', 'x', 'now')).toBe('axb')
    expect(add('BCDb', 'x', 'now', 'C')).toBe('Cxb')
  })
})
