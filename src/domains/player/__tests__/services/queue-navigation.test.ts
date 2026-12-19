import { describe, expect, it } from 'vitest'
import { currentOf, queueOf, run } from '@player/__tests__/helpers/queue'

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

  it('history lists an item once, at its latest position', () => {
    const state = run(
      [
        { type: 'jumpTo', uid: 'b' },
        { type: 'jumpTo', uid: 'a' },
        { type: 'jumpTo', uid: 'b' },
      ],
      queueOf('a', 'b', 'c')
    )
    expect(state.history).toEqual(['b', 'a'])
    expect(new Set(state.history).size).toBe(state.history.length)
  })
})

describe('next that wraps', () => {
  it('goes back to the first item at the end of the queue, once', () => {
    const state = run([{ type: 'jumpTo', uid: 'b' }], queueOf('a', 'b'))
    expect(currentOf(run([{ type: 'next', reason: 'ended' }], state))).toBe('b')
    expect(
      currentOf(run([{ type: 'next', reason: 'ended', wrap: true }], state))
    ).toBe('a')
  })

  it('replays the only item of a queue', () => {
    const state = queueOf('a')
    const next = run([{ type: 'next', reason: 'ended', wrap: true }], state)
    expect(next.restartNonce).toBe(state.restartNonce + 1)
  })
})
