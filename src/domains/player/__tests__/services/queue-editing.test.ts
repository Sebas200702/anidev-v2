import { describe, expect, it } from 'vitest'
import { createQueueState } from '@player/services/queue'
import {
  currentOf,
  makeItem,
  queueOf,
  run,
} from '@player/__tests__/helpers/queue'

describe('queue editing', () => {
  it('enqueue appends and makes the first item current', () => {
    const state = queueOf('a', 'b')
    expect(state.order).toEqual(['a', 'b'])
    expect(state.playOrder).toEqual(['a', 'b'])
    expect(currentOf(state)).toBe('a')
    expect(state.revision).toBe(2)
  })

  it('enqueue ignores a uid that is already queued', () => {
    const state = run([{ type: 'enqueue', item: makeItem('a') }], queueOf('a'))
    expect(state.order).toEqual(['a'])
    expect(state.revision).toBe(1)
  })

  it('enqueue ignores a resource that is already queued under another uid', () => {
    const again = { ...makeItem('a'), uid: 'a-again' }
    const state = run([{ type: 'enqueue', item: again }], queueOf('a'))
    expect(state.order).toEqual(['a'])
  })

  it('enqueue adds a title that is already queued when repeats are allowed', () => {
    const state = run(
      [{ type: 'enqueue', item: makeItem('a'), allowRepeats: true }],
      queueOf('a')
    )
    expect(state.order).toHaveLength(2)
    expect(state.order[0]).toBe('a')
    expect(state.items[state.order[1] as string]?.resourceId).toBe('music:a')
    expect(new Set(state.order).size).toBe(2)
  })

  it('enqueueMany with repeats keeps every copy under its own uid', () => {
    const state = run([
      {
        type: 'enqueueMany',
        items: [makeItem('a'), makeItem('a')],
        allowRepeats: true,
      },
    ])
    expect(state.order).toHaveLength(2)
    expect(new Set(state.order).size).toBe(2)
  })

  it('playNext puts a queued title right after the current one when repeats are allowed', () => {
    const state = run(
      [{ type: 'playNext', item: makeItem('b'), allowRepeats: true }],
      queueOf('a', 'b')
    )
    expect(state.order).toHaveLength(3)
    expect(state.items[state.order[1] as string]?.resourceId).toBe('music:b')
  })

  it('enqueue turns an auto-queued resource into a user item once', () => {
    const auto = { ...makeItem('b'), origin: 'auto' as const }
    const base = run([{ type: 'enqueueMany', items: [makeItem('a'), auto] }])
    const again = { ...makeItem('b'), uid: 'b-again', origin: 'user' as const }
    const state = run([{ type: 'enqueue', item: again }], base)
    expect(state.order).toEqual(['a', 'b'])
    expect(state.items.b?.origin).toBe('user')
  })

  it('playNow jumps to a resource already queued under another uid', () => {
    const base = queueOf('a', 'b')
    const again = { ...makeItem('b'), uid: 'b-again' }
    const state = run([{ type: 'playNow', item: again }], base)
    expect(state.order).toEqual(['b'])
    expect(currentOf(state)).toBe('b')
  })

  it('enqueueMany appends several items in one revision', () => {
    const state = run([
      { type: 'enqueueMany', items: [makeItem('a'), makeItem('b')] },
    ])
    expect(state.order).toEqual(['a', 'b'])
    expect(state.revision).toBe(1)
  })

  it('playNext inserts right after the current item', () => {
    const state = run(
      [{ type: 'playNext', item: makeItem('x') }],
      queueOf('a', 'b')
    )
    expect(state.playOrder).toEqual(['a', 'x', 'b'])
    expect(state.order).toEqual(['a', 'x', 'b'])
    expect(currentOf(state)).toBe('a')
  })

  it('playNow starts the item and drops the replaced one (another context)', () => {
    const state = run(
      [{ type: 'playNow', item: makeItem('x') }],
      queueOf('a', 'b')
    )
    expect(state.playOrder).toEqual(['x', 'b'])
    expect(currentOf(state)).toBe('x')
    expect(state.history).toEqual([])
  })

  it('playNow on an empty queue just starts the item', () => {
    const state = run([{ type: 'playNow', item: makeItem('x') }])
    expect(currentOf(state)).toBe('x')
    expect(state.history).toEqual([])
  })

  it('remove before the cursor keeps the current item', () => {
    const state = run(
      [
        { type: 'jumpTo', uid: 'c' },
        { type: 'remove', uid: 'a' },
      ],
      queueOf('a', 'b', 'c')
    )
    expect(state.order).toEqual(['b', 'c'])
    expect(currentOf(state)).toBe('c')
  })

  it('remove of the current item moves to the one that followed it', () => {
    const state = run([{ type: 'remove', uid: 'a' }], queueOf('a', 'b'))
    expect(currentOf(state)).toBe('b')
  })

  it('remove of the last item empties the queue', () => {
    const state = run([{ type: 'remove', uid: 'a' }], queueOf('a'))
    expect(state.cursor).toBe(-1)
    expect(state.items).toEqual({})
  })

  it('clear empties the queue and the history', () => {
    const state = run(
      [{ type: 'next', reason: 'user' }, { type: 'clear' }],
      queueOf('a', 'b')
    )
    expect(state).toMatchObject({ ...createQueueState(), revision: 4 })
  })

  it('move reorders linearly and follows the current item', () => {
    const state = run(
      [{ type: 'move', uid: 'c', toIndex: 0 }],
      queueOf('a', 'b', 'c')
    )
    expect(state.order).toEqual(['c', 'a', 'b'])
    expect(state.playOrder).toEqual(['c', 'a', 'b'])
    expect(currentOf(state)).toBe('a')
  })

  it('move under shuffle edits playOrder after the cursor only', () => {
    const shuffled = run(
      [{ type: 'setShuffle', enabled: true, seed: 3 }],
      queueOf('a', 'b', 'c', 'd', 'e')
    )
    const [head, second, , , last] = shuffled.playOrder
    const state = run([{ type: 'move', uid: last, toIndex: 1 }], shuffled)
    expect(state.playOrder[0]).toBe(head)
    expect(state.playOrder[1]).toBe(last)
    expect(state.playOrder[2]).toBe(second)
    expect(state.order).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('move under shuffle never touches the current item or earlier', () => {
    const shuffled = run(
      [{ type: 'setShuffle', enabled: true, seed: 3 }],
      queueOf('a', 'b', 'c')
    )
    const state = run(
      [{ type: 'move', uid: shuffled.playOrder[0], toIndex: 2 }],
      shuffled
    )
    expect(state.playOrder).toEqual(shuffled.playOrder)
  })
})
