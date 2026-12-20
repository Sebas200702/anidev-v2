/**
 * Unit tests for the pure parts of the scene-hash lab.
 *
 * @module domains/search/__tests__/components/scene-hash-lab
 */
import { describe, expect, it } from 'vitest'
import {
  histogram,
  percentile,
  percentWithin,
  projectEpisodeBytes,
} from '@search/components/scene-hash-lab/lab-stats'
import { matchSample } from '@search/components/scene-hash-lab/match-frames'
import {
  newLabState,
  summarize,
} from '@search/components/scene-hash-lab/lab-summary'

const frames = [
  { ptsMs: 0, phash: 0n, dhash: 0n },
  { ptsMs: 1_000, phash: 0b111n, dhash: 0n },
  { ptsMs: 5_000, phash: 0n, dhash: 0b1n },
]

describe('matchSample', () => {
  it('takes the minimum distances within ±1 s only', () => {
    // window [0, 2000]: frames at 0 and 1000
    const m = matchSample(1_000, 0n, 0n, frames)
    expect(m).toEqual({ ptsMs: 1_000, minP: 0, minD: 0, minCombined: 0 })
    // window [4500, 6500]: only the frame at 5000
    const far = matchSample(5_500, 0n, 0n, frames)
    expect(far).toMatchObject({ minP: 0, minD: 1, minCombined: 1 })
  })

  it('reports null outside the indexed range', () => {
    expect(matchSample(60_000, 0n, 0n, frames)).toEqual({
      ptsMs: 60_000,
      minP: null,
      minD: null,
      minCombined: null,
    })
  })
})

describe('lab stats', () => {
  it('computes nearest-rank percentiles', () => {
    expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3)
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10)
    expect(percentile([], 95)).toBe(0)
  })

  it('bins values and clamps the last bin', () => {
    expect(histogram([0, 1, 2, 31, 99], 2, 17)).toEqual([
      2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1,
    ])
  })

  it('computes the share within a distance and the episode payload', () => {
    expect(percentWithin([0, 5, 12, 13], 12)).toBe(75)
    expect(percentWithin([], 12)).toBe(0)
    expect(projectEpisodeBytes(20)).toBe(86_400)
  })

  it('summarizes live state', () => {
    const state = newLabState()
    state.matches.push(
      { ptsMs: 0, minP: 1, minD: 3, minCombined: 4 },
      { ptsMs: 1, minP: null, minD: null, minCombined: null }
    )
    state.hashMs.push(2)
    state.workerTotalMs.push(4)
    state.mainMs.push(1)
    state.jsonBytes = 52
    const s = summarize(state, 12)
    expect(s.withinIndexWindow).toBe(1)
    expect(s.pctCombinedWithin).toBe(100)
    expect(s.bytesPerFrameJson).toBe(52)
    expect(s.episode24minJsonBytes).toBe(224_640)
  })
})
