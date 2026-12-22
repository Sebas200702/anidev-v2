import { describe, expect, it } from 'vitest'
import type { PartyMediaItem } from '@party/schemas'
import { type QueueState, applyQueueCommand } from '@party/utils/apply-queue'

const item = (uid: string): PartyMediaItem => ({
  uid,
  kind: 'music',
  resourceId: `music:${uid}`,
  title: uid,
  payload: {},
})
const queueOf = (...uids: string[]): QueueState => ({
  items: Object.fromEntries(uids.map((uid) => [uid, item(uid)])),
  order: uids,
})
const run = (
  queue: QueueState,
  type: string,
  payload: unknown,
  current: string | null = null
) =>
  applyQueueCommand(
    queue,
    { id: 'c', baseRevision: 0, type, payload } as never,
    current
  )
const invalid = (fn: () => unknown) =>
  expect(fn).toThrowError(
    expect.objectContaining({ code: 'PARTY_QUEUE_INVALID' })
  )

describe('enqueue', () => {
  it('appends to the end by default', () => {
    const { queue } = run(queueOf('a'), 'enqueue', {
      items: [item('b'), item('c')],
    })
    expect(queue.order).toEqual(['a', 'b', 'c'])
    expect(Object.keys(queue.items).sort()).toEqual(['a', 'b', 'c'])
  })

  it('inserts right after the current item with position next, in the given order', () => {
    const { queue } = run(
      queueOf('a', 'b', 'c'),
      'enqueue',
      { items: [item('x'), item('y')], position: 'next' },
      'a'
    )
    expect(queue.order).toEqual(['a', 'x', 'y', 'b', 'c'])
  })

  it('puts next items first when nothing is current', () => {
    const { queue } = run(queueOf('a'), 'enqueue', {
      items: [item('x')],
      position: 'next',
    })
    expect(queue.order).toEqual(['x', 'a'])
  })

  it('rejects duplicate uids, inside the command or against the queue', () => {
    invalid(() => run(queueOf('a'), 'enqueue', { items: [item('a')] }))
    invalid(() => run(queueOf(), 'enqueue', { items: [item('b'), item('b')] }))
  })

  it('rejects overflowing the room queue limit', () => {
    const full = queueOf(...Array.from({ length: 500 }, (_, i) => `i${i}`))
    invalid(() => run(full, 'enqueue', { items: [item('extra')] }))
  })

  it('does not mutate the previous state', () => {
    const before = queueOf('a')
    run(before, 'enqueue', { items: [item('b')] })
    expect(before).toEqual(queueOf('a'))
  })
})

describe('remove', () => {
  it('drops the item from items and order, current unchanged', () => {
    const result = run(queueOf('a', 'b', 'c'), 'remove', { uid: 'b' }, 'a')
    expect(result.queue.order).toEqual(['a', 'c'])
    expect(result.queue.items).not.toHaveProperty('b')
    expect(result.currentUid).toBe('a')
  })

  it('moves the current item on to the one that slides into its place', () => {
    expect(
      run(queueOf('a', 'b', 'c'), 'remove', { uid: 'b' }, 'b').currentUid
    ).toBe('c')
  })

  it('ends with no current item when the last current item is removed', () => {
    expect(
      run(queueOf('a', 'b'), 'remove', { uid: 'b' }, 'b').currentUid
    ).toBeNull()
  })

  it('rejects an unknown uid', () => {
    invalid(() => run(queueOf('a'), 'remove', { uid: 'zzz' }))
  })
})

describe('move', () => {
  it('reorders to the target index', () => {
    expect(
      run(queueOf('a', 'b', 'c'), 'move', { uid: 'a', toIndex: 2 }).queue.order
    ).toEqual(['b', 'c', 'a'])
    expect(
      run(queueOf('a', 'b', 'c'), 'move', { uid: 'c', toIndex: 0 }).queue.order
    ).toEqual(['c', 'a', 'b'])
  })

  it('keeps the current item', () => {
    expect(
      run(queueOf('a', 'b'), 'move', { uid: 'a', toIndex: 1 }, 'a').currentUid
    ).toBe('a')
  })

  it('rejects an unknown uid or an index outside the queue', () => {
    invalid(() => run(queueOf('a'), 'move', { uid: 'zzz', toIndex: 0 }))
    invalid(() => run(queueOf('a', 'b'), 'move', { uid: 'a', toIndex: 2 }))
  })
})

describe('clear', () => {
  it('drops everything but what is playing', () => {
    const result = run(queueOf('a', 'b'), 'clear', undefined, 'a')
    expect(result.queue).toEqual(queueOf('a'))
    expect(result.currentUid).toBe('a')
  })

  it('empties the queue when nothing plays', () => {
    const result = run(queueOf('a', 'b'), 'clear', undefined, null)
    expect(result.queue).toEqual({ items: {}, order: [] })
    expect(result.currentUid).toBeNull()
  })
})

describe('next / previous', () => {
  it('next goes to the following item, and past the end to nothing', () => {
    expect(run(queueOf('a', 'b'), 'next', undefined, 'a').currentUid).toBe('b')
    expect(run(queueOf('a', 'b'), 'next', undefined, 'b').currentUid).toBeNull()
  })

  it('next with nothing current starts at the first item', () => {
    expect(run(queueOf('a', 'b'), 'next', undefined, null).currentUid).toBe('a')
  })

  it('previous goes back, and at the start stays on the first item', () => {
    expect(run(queueOf('a', 'b'), 'previous', undefined, 'b').currentUid).toBe(
      'a'
    )
    expect(run(queueOf('a', 'b'), 'previous', undefined, 'a').currentUid).toBe(
      'a'
    )
  })

  it('both reject an empty queue and leave the queue unchanged otherwise', () => {
    invalid(() => run(queueOf(), 'next', undefined, null))
    invalid(() => run(queueOf(), 'previous', undefined, null))
    const queue = queueOf('a', 'b')
    expect(run(queue, 'next', undefined, 'a').queue).toEqual(queue)
  })

  it('a current uid no longer in the queue is treated as no current item', () => {
    expect(run(queueOf('a', 'b'), 'next', undefined, 'gone').currentUid).toBe(
      'a'
    )
  })
})
