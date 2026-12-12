import { describe, expect, it } from 'vitest'
import { currentOf, makeItem, queueOf, run } from '../helpers/queue'

describe('queue navigation', () => {
  it('next archives the current item and advances', () => {
    const state = run([{ type: 'next', reason: 'user' }], queueOf('a', 'b'))
    expect(currentOf(state)).toBe('b')
    expect(state.history).toEqual(['a'])
  })

  it('next at the end does nothing under repeat off', () => {
    const state = run([{ type: 'next', reason: 'user' }], queueOf('a'))
    expect(currentOf(state)).toBe('a')
    expect(state.revision).toBe(1)
  })

  it('next at the end wraps under repeat all', () => {
    const state = run(
      [
        { type: 'setRepeat', mode: 'all' },
        { type: 'next', reason: 'user' },
      ],
      queueOf('a', 'b', 'c')
    )
    expect(currentOf(state)).toBe('b')
    const wrapped = run(
      [
        { type: 'next', reason: 'user' },
        { type: 'next', reason: 'user' },
      ],
      state
    )
    expect(currentOf(wrapped)).toBe('a')
  })

  it('an ended item restarts under repeat one, a user skip moves on', () => {
    const base = run([{ type: 'setRepeat', mode: 'one' }], queueOf('a', 'b'))
    const ended = run([{ type: 'next', reason: 'ended' }], base)
    expect(currentOf(ended)).toBe('a')
    expect(ended.restartNonce).toBe(1)
    const skipped = run([{ type: 'next', reason: 'user' }], base)
    expect(currentOf(skipped)).toBe('b')
  })

  it('previous restarts the item past 3 seconds', () => {
    const state = run(
      [
        { type: 'next', reason: 'user' },
        { type: 'previous', positionSeconds: 3.5 },
      ],
      queueOf('a', 'b')
    )
    expect(currentOf(state)).toBe('b')
    expect(state.restartNonce).toBe(1)
    expect(state.history).toEqual(['a'])
  })

  it('previous within 3 seconds pops the history', () => {
    const state = run(
      [
        { type: 'next', reason: 'user' },
        { type: 'next', reason: 'user' },
        { type: 'previous', positionSeconds: 3 },
      ],
      queueOf('a', 'b', 'c')
    )
    expect(currentOf(state)).toBe('b')
    expect(state.history).toEqual(['a'])
  })

  it('previous with empty history restarts the item', () => {
    const state = run(
      [{ type: 'previous', positionSeconds: 0 }],
      queueOf('a', 'b')
    )
    expect(currentOf(state)).toBe('a')
    expect(state.restartNonce).toBe(1)
  })

  it('previous brings back an item removed from the queue', () => {
    const state = run(
      [
        { type: 'next', reason: 'user' },
        { type: 'remove', uid: 'a' },
        { type: 'previous', positionSeconds: 0 },
      ],
      queueOf('a', 'b')
    )
    expect(state.playOrder).toEqual(['a', 'b'])
    expect(currentOf(state)).toBe('a')
  })

  it('previous follows the history under shuffle', () => {
    const shuffled = run(
      [{ type: 'setShuffle', enabled: true, seed: 11 }],
      queueOf('a', 'b', 'c', 'd')
    )
    const played = shuffled.playOrder[0]
    const state = run(
      [
        { type: 'next', reason: 'user' },
        { type: 'previous', positionSeconds: 0 },
      ],
      shuffled
    )
    expect(currentOf(state)).toBe(played)
  })

  it('jumpTo archives the current item and moves the cursor', () => {
    const state = run([{ type: 'jumpTo', uid: 'c' }], queueOf('a', 'b', 'c'))
    expect(currentOf(state)).toBe('c')
    expect(state.history).toEqual(['a'])
  })

  it('caps the history at 100 entries', () => {
    const uids = Array.from({ length: 105 }, (_, index) => `t${index}`)
    const state = run(
      uids.slice(1).map(() => ({ type: 'next', reason: 'user' }) as const),
      queueOf(...uids)
    )
    expect(state.history).toHaveLength(100)
    expect(state.history[0]).toBe('t4')
  })
})

describe('queue modes', () => {
  it('shuffle keeps the current item at the head and is reproducible', () => {
    const base = run(
      [{ type: 'next', reason: 'user' }],
      queueOf('a', 'b', 'c', 'd')
    )
    const first = run([{ type: 'setShuffle', enabled: true, seed: 5 }], base)
    const again = run([{ type: 'setShuffle', enabled: true, seed: 5 }], base)
    expect(first.playOrder[0]).toBe('b')
    expect(first.cursor).toBe(0)
    expect(first.playOrder).toEqual(again.playOrder)
    expect(first.order).toEqual(['a', 'b', 'c', 'd'])
  })

  it('turning shuffle off returns to order at the current item', () => {
    const state = run(
      [
        { type: 'setShuffle', enabled: true, seed: 5 },
        { type: 'next', reason: 'user' },
        { type: 'setShuffle', enabled: false, seed: 5 },
      ],
      queueOf('a', 'b', 'c', 'd')
    )
    const current = state.order[state.cursor]
    expect(state.playOrder).toEqual(state.order)
    expect(state.history).toEqual(['a'])
    expect(current).not.toBe('a')
  })

  it('restoreHistory replaces the history and keeps its items', () => {
    const state = run(
      [{ type: 'restoreHistory', entries: [makeItem('x'), makeItem('y')] }],
      queueOf('a')
    )
    expect(state.history).toEqual(['x', 'y'])
    expect(Object.keys(state.items).sort()).toEqual(['a', 'x', 'y'])
  })

  it('revision increments once per applied command', () => {
    const state = run(
      [
        { type: 'setRepeat', mode: 'all' },
        { type: 'setRepeat', mode: 'all' },
      ],
      queueOf('a')
    )
    expect(state.revision).toBe(2)
  })
})
