/**
 * Tests for {@link getStoryOrder}.
 *
 * @module domains/anime/__tests__/mappers/anime-timeline-story-order
 */
import { describe, expect, it } from 'vitest'
import { getStoryOrder } from '@anime/mappers/anime-timeline'

const edge = (fromMalId: number, toMalId: number) => ({ fromMalId, toMalId })

describe('getStoryOrder', () => {
  it('keeps the release order without edges', () => {
    expect(getStoryOrder([1, 2, 3], [])).toEqual([1, 2, 3])
  })

  it('puts a prequel that aired later first (JJK 0)', () => {
    // 10 = season 1, 11 = Jujutsu Kaisen 0 (prequel, aired later), 12 = S2
    expect(getStoryOrder([10, 11, 12], [edge(11, 10), edge(10, 12)])).toEqual([
      11, 10, 12,
    ])
  })

  it('uses the release order as tiebreak among ready titles', () => {
    expect(getStoryOrder([1, 2, 3, 4], [edge(4, 3)])).toEqual([1, 2, 4, 3])
  })

  it('ignores self, duplicate and out-of-chain edges', () => {
    expect(
      getStoryOrder([1, 2], [edge(1, 1), edge(1, 2), edge(1, 2), edge(9, 1)])
    ).toEqual([1, 2])
  })

  it('falls back to the release order on a cycle', () => {
    expect(
      getStoryOrder([1, 2, 3], [edge(1, 2), edge(2, 3), edge(3, 1)])
    ).toEqual([1, 2, 3])
  })
})
