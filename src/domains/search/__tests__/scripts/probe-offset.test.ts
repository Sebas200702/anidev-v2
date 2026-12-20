/**
 * Time-offset search and aggregation of the scene probe comparison (S28 T41).
 *
 * @module domains/search/__tests__/scripts/probe-offset
 */
import { describe, expect, it } from 'vitest'
import {
  bestOffset,
  summarizeOffsets,
} from '../../../../../scripts/scene-index/probe-offset'

describe('bestOffset', () => {
  const cands = [
    { offsetMs: -500, dist: 20 },
    { offsetMs: -42, dist: 3 },
    { offsetMs: 0, dist: 6 },
    { offsetMs: 41, dist: 3 },
    { offsetMs: 500, dist: 25 },
  ]

  it('returns the minimum distance and the distance at zero', () => {
    expect(bestOffset(cands)).toEqual({ offsetMs: 41, dist: 3, dist0: 6 })
  })

  it('breaks ties toward the smaller absolute offset', () => {
    const r = bestOffset([
      { offsetMs: 200, dist: 2 },
      { offsetMs: -100, dist: 2 },
    ])
    expect(r?.offsetMs).toBe(-100)
  })

  it('takes the candidate nearest to zero as offset 0', () => {
    const r = bestOffset([
      { offsetMs: -30, dist: 9 },
      { offsetMs: 40, dist: 1 },
    ])
    expect(r?.dist0).toBe(9)
  })

  it('returns null for no candidates', () => {
    expect(bestOffset([])).toBeNull()
  })
})

describe('summarizeOffsets', () => {
  it('aggregates median offset and distance rates', () => {
    const s = summarizeOffsets(
      [
        { offsetMs: 0, dist: 0, dist0: 0 },
        { offsetMs: 1000, dist: 4, dist0: 30 },
        { offsetMs: 1000, dist: 6, dist0: 28 },
        { offsetMs: -41, dist: 20, dist0: 24 },
      ],
      12
    )
    expect(s.n).toBe(4)
    expect(s.medianOffsetMs).toBe(500)
    expect(s.pctBestAtZero).toBe(50)
    expect(s.pctWithinAtZero).toBe(25)
    expect(s.pctWithinBest).toBe(75)
    expect(s.meanBest).toBeCloseTo(7.5, 6)
    expect(s.meanAtZero).toBeCloseTo(20.5, 6)
  })

  it('handles an empty list', () => {
    expect(summarizeOffsets([], 12).n).toBe(0)
  })
})
