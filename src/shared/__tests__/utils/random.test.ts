/**
 * Tests for the seedable random helpers.
 *
 * @module shared/__tests__/utils/random
 * @remarks
 * `random` is injected, so every helper is exercised deterministically.
 */
import { pickOne, sampleInOrder, shuffle } from '@utils/random'
import { describe, expect, it } from 'vitest'

/** Returns a `random` that yields the given values in order, cycling. */
const sequence = (...values: number[]) => {
  let index = 0
  return () => values[index++ % values.length]
}

describe('pickOne', () => {
  it('maps the unit interval onto the list', () => {
    expect(pickOne(['a', 'b', 'c'], () => 0)).toBe('a')
    expect(pickOne(['a', 'b', 'c'], () => 0.5)).toBe('b')
    expect(pickOne(['a', 'b', 'c'], () => 0.9999)).toBe('c')
  })

  it('never overflows when random returns 1', () => {
    expect(pickOne(['a', 'b'], () => 1)).toBe('b')
  })
})

describe('shuffle', () => {
  it('keeps every element exactly once', () => {
    const list = [1, 2, 3, 4, 5]
    const result = shuffle(list, sequence(0.7, 0.1, 0.4, 0.9))

    expect([...result].sort()).toEqual(list)
  })

  it('changes the order with the random source', () => {
    const list = [1, 2, 3, 4, 5]

    expect(shuffle(list, () => 0)).not.toEqual(shuffle(list, () => 0.99))
  })

  it('does not mutate its input', () => {
    const list = [1, 2, 3]
    shuffle(list, () => 0)

    expect(list).toEqual([1, 2, 3])
  })
})

describe('sampleInOrder', () => {
  const pool = ['a', 'b', 'c', 'd', 'e']

  it('takes distinct items and keeps the pool order', () => {
    const sample = sampleInOrder(pool, 3, sequence(0.9, 0.1, 0.5))

    expect(sample).toHaveLength(3)
    expect(new Set(sample).size).toBe(3)
    expect(sample).toEqual([...sample].sort())
  })

  it('returns a copy of the whole pool when it is not larger than count', () => {
    expect(sampleInOrder(pool, 9, Math.random)).toEqual(pool)
  })
})
