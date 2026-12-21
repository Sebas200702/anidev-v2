import { describe, expect, it } from 'vitest'
import { makeItem, queueOf, run } from '@player/__tests__/helpers/queue'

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

  it('restoreHistory drops repeated entries saved by older versions', () => {
    const entries = [makeItem('x'), makeItem('y'), makeItem('x')]
    const state = run([{ type: 'restoreHistory', entries }], queueOf('a'))
    expect(state.history).toEqual(['y', 'x'])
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
