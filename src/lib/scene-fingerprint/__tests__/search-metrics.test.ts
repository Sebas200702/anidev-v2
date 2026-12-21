import { describe, expect, it } from 'vitest'
import {
  percentile,
  scoreQuery,
  sweepThresholds,
  zeroFpPoint,
} from '@lib/scene-fingerprint/search-metrics'

describe('percentile', () => {
  it('uses nearest rank on unsorted values', () => {
    const v = [9, 1, 5, 3, 7]
    expect(percentile(v, 50)).toBe(5)
    expect(percentile(v, 95)).toBe(9)
    expect(percentile(v, 0)).toBe(1)
    expect(percentile([], 50)).toBe(0)
  })
})

describe('scoreQuery', () => {
  const truth = { malId: 1, episode: 2, t: 100 }
  it('scores anime, episode, time (+-5 s) and recall@10', () => {
    const ranked = [
      { malId: 1, episode: 2, tSec: 104 },
      { malId: 9, episode: 1, tSec: 0 },
    ]
    expect(scoreQuery(ranked, truth)).toEqual({
      anime: true,
      episode: true,
      time: true,
      recall10: true,
    })
  })
  it('time fails beyond 5 s or in another episode', () => {
    expect(scoreQuery([{ malId: 1, episode: 2, tSec: 106 }], truth).time).toBe(
      false
    )
    expect(scoreQuery([{ malId: 1, episode: 3, tSec: 100 }], truth)).toEqual({
      anime: true,
      episode: false,
      time: false,
      recall10: true,
    })
  })
  it('recall@10 finds the anime below rank 1 but only within 10', () => {
    const wrong = (i: number) => ({ malId: 100 + i, episode: 1, tSec: 0 })
    const at = (rank: number) => {
      const r = Array.from({ length: 12 }, (_, i) => wrong(i))
      r[rank - 1] = { malId: 1, episode: 2, tSec: 100 }
      return scoreQuery(r, truth)
    }
    expect(at(10)).toMatchObject({ anime: false, recall10: true })
    expect(at(11).recall10).toBe(false)
  })
  it('an empty result scores false everywhere', () => {
    expect(scoreQuery([], truth)).toEqual({
      anime: false,
      episode: false,
      time: false,
      recall10: false,
    })
  })
})

describe('threshold sweep', () => {
  const pos = [
    { distance: 1, correct: true },
    { distance: 2, correct: true },
    { distance: 6, correct: false },
    { distance: 8, correct: true },
  ]
  const neg = [5, 7, 9]

  it('counts accepted positives, correct ones and false positives', () => {
    const pts = sweepThresholds(pos, neg, 50)
    const at5 = pts.find((p) => p.threshold === 5)
    expect(at5).toMatchObject({
      accepted: 2,
      correct: 2,
      coverage: 0.5,
      precision: 1,
      fp: 1,
      fpRate: 1 / 3,
    })
  })

  it('zeroFpPoint is the largest candidate below the lowest negative', () => {
    expect(zeroFpPoint(pos, neg)).toMatchObject({
      threshold: 2,
      correct: 2,
      coverage: 0.5,
      fp: 0,
    })
  })

  it('without negatives there is no zero-FP point and fp rates are null', () => {
    expect(zeroFpPoint(pos, [])).toBeNull()
    expect(sweepThresholds(pos, [], 5)[0].fpRate).toBeNull()
  })

  it('returns at most `steps` points in ascending threshold order', () => {
    const pts = sweepThresholds(pos, neg, 3)
    expect(pts.length).toBeLessThanOrEqual(3)
    expect(pts.map((p) => p.threshold)).toEqual(
      [...pts.map((p) => p.threshold)].sort((a, b) => a - b)
    )
  })
})
