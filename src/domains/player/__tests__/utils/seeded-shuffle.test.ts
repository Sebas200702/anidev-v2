import { describe, expect, it } from 'vitest'
import { seededShuffle } from '@player/utils/seeded-shuffle'

const LIST = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

describe('seededShuffle', () => {
  it('returns the same permutation for the same seed', () => {
    expect(seededShuffle(LIST, 42)).toEqual(seededShuffle(LIST, 42))
  })

  it('returns a different permutation for another seed', () => {
    expect(seededShuffle(LIST, 1)).not.toEqual(seededShuffle(LIST, 2))
  })

  it('keeps every element exactly once and does not mutate the input', () => {
    const input = [...LIST]
    const result = seededShuffle(input, 7)
    expect([...result].sort()).toEqual(LIST)
    expect(input).toEqual(LIST)
  })

  it('pins the given head element first', () => {
    const result = seededShuffle(LIST, 99, 'e')
    expect(result[0]).toBe('e')
    expect([...result].sort()).toEqual(LIST)
  })

  it('ignores a pinned element that is not in the list', () => {
    expect([...seededShuffle(LIST, 5, 'zz')].sort()).toEqual(LIST)
  })
})
