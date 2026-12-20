/**
 * Pure parts of the S28 spot-check bench: timestamp picking outside op/ed,
 * covering-segment selection, nearest-frame match and aggregation.
 *
 * @module domains/search/__tests__/scripts/spot-check-logic
 */
import { describe, expect, it } from 'vitest'
import {
  aggregate,
  type EpisodeResult,
  percentile,
} from '../../../../../scripts/scene-index/spot-check-aggregate'
import {
  coveringSegments,
  nearestMatch,
  pickTimestamps,
} from '../../../../../scripts/scene-index/spot-check-logic'

const seq = (...v: number[]) => {
  let i = 0
  return () => v[i++ % v.length]
}

describe('pickTimestamps', () => {
  const frames = [
    { ptsMs: 0, segment: 'op' as const },
    { ptsMs: 1000, segment: null },
    { ptsMs: 2000, segment: null },
    { ptsMs: 3000, segment: 'ed' as const },
    { ptsMs: 4000, segment: null },
  ]

  it('never picks an op/ed frame and returns distinct sorted times', () => {
    const out = pickTimestamps(frames, 3, seq(0, 0.4, 0.99))
    expect(out).toEqual([1000, 2000, 4000])
  })

  it('caps k at the number of eligible frames', () => {
    expect(pickTimestamps(frames, 10, seq(0.1, 0.5, 0.9)).length).toBe(3)
  })

  it('returns [] when no frame is eligible', () => {
    expect(pickTimestamps([{ ptsMs: 1, segment: 'op' }], 2, seq(0.5))).toEqual(
      []
    )
  })
})

describe('coveringSegments', () => {
  const pl = { segments: [{ dur: 10 }, { dur: 10 }, { dur: 5 }] }

  it('maps each time to its segment with the offset inside it', () => {
    expect(coveringSegments(pl, [12_500])).toEqual([
      { index: 1, start: 10, offsets: [2.5] },
    ])
  })

  it('groups times in one segment so it is fetched once', () => {
    const out = coveringSegments(pl, [1000, 9000, 21_000])
    expect(out.map((s) => s.index)).toEqual([0, 2])
    expect(out[0].offsets).toEqual([1, 9])
  })

  it('clamps a time past the end into the last segment', () => {
    expect(coveringSegments(pl, [99_000])[0].index).toBe(2)
  })
})

describe('nearestMatch', () => {
  const stored = [
    { ptsMs: 1000, phash: 0n, dhash: 0n },
    { ptsMs: 1500, phash: 0b111n, dhash: 0n },
    { ptsMs: 5000, phash: 0n, dhash: 0n },
  ]

  it('takes the minimum combined distance within the window', () => {
    expect(nearestMatch({ phash: 1n, dhash: 1n }, stored, 1200)).toEqual({
      dist: 2,
      ptsMs: 1000,
    })
  })

  it('ignores frames outside +-1 s', () => {
    expect(nearestMatch({ phash: 0n, dhash: 0n }, stored, 3000)).toBeNull()
  })

  it('treats signed and unsigned 64-bit values alike', () => {
    const s = [{ ptsMs: 0, phash: -1n, dhash: 0n }]
    expect(nearestMatch({ phash: 2n ** 64n - 1n, dhash: 0n }, s, 0)?.dist).toBe(
      0
    )
  })
})

describe('percentile', () => {
  it('interpolates nothing: nearest rank', () => {
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3)
    expect(percentile([1, 2, 3, 4, 5], 95)).toBe(5)
    expect(percentile([], 50)).toBe(0)
  })
})

const ep = (o: Partial<EpisodeResult>): EpisodeResult => ({
  malId: 1,
  ep: 1,
  resolveMs: 100,
  downloadMs: 200,
  decodeMs: 50,
  hashMs: 10,
  bytes: 1000,
  segments: 2,
  distances: [0, 5],
  ...o,
})

describe('aggregate', () => {
  it('computes time, bytes, match rate and histogram', () => {
    const a = aggregate(
      [ep({}), ep({ bytes: 3000, distances: [20, null] })],
      12
    )
    expect(a.episodes).toBe(2)
    expect(a.checks).toBe(4)
    expect(a.matchRate).toBe(0.5)
    expect(a.totalMs.median).toBe(360)
    expect(a.bytes.p95).toBe(3000)
    expect(a.histogram).toEqual({
      '0': 1,
      '1-3': 0,
      '4-7': 1,
      '8-12': 0,
      '13-20': 1,
      '21+': 0,
      none: 1,
    })
  })
})
