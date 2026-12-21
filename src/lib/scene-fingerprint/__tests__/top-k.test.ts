import { describe, expect, it } from 'vitest'
import { topK } from '@lib/scene-fingerprint/top-k'

describe('topK', () => {
  it('returns the indices of the k smallest values, ascending', () => {
    const d = Float64Array.from([5, 1, 4, 2, 3, 0])
    expect(Array.from(topK(d, 3))).toEqual([5, 1, 3])
  })

  it('breaks ties by index and handles k larger than the input', () => {
    const d = Float64Array.from([2, 1, 2, 1])
    expect(Array.from(topK(d, 10))).toEqual([1, 3, 0, 2])
    expect(Array.from(topK(d, 0))).toEqual([])
  })

  it('matches a full sort on random data', () => {
    const d = Float64Array.from(
      { length: 500 },
      (_, i) => ((i * 7919) % 211) / 3
    )
    const expected = Array.from(d.keys())
      .sort((a, b) => d[a] - d[b] || a - b)
      .slice(0, 50)
    expect(Array.from(topK(d, 50))).toEqual(expected)
  })
})
