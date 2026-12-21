/**
 * Decision rule, sampling and source mapping of the crowd verifier (S29).
 *
 * @module domains/search/__tests__/scripts/crowd-logic
 */
import { describe, expect, it } from 'vitest'
import {
  afterFailure,
  crowdSource,
  decide,
  distances,
  pickFrameTimes,
  sourceProvider,
  toClaimed,
} from '../../../../../scripts/scene-index/crowd-logic'
import type { CrowdEntry } from '../../../../../scripts/scene-index/crowd-types'

const seq = (...v: number[]) => {
  let i = 0
  return () => v[i++ % v.length]
}

describe('decide', () => {
  it('accepts when enough decoded frames are within the distance', () => {
    const v = decide([0, 4, 12, 30, null], { minMatch: 3 }, 12)
    expect(v).toEqual({
      outcome: 'accept',
      matches: 3,
      checked: 5,
      required: 3,
    })
  })

  it('rejects below min-match and treats null and 13 as misses', () => {
    const v = decide([0, 13, null, 40, 12], { minMatch: 3 }, 12)
    expect(v.outcome).toBe('reject')
    expect(v.matches).toBe(2)
  })

  it('caps the requirement at the frames checked', () => {
    expect(decide([2], { minMatch: 3 }, 12).outcome).toBe('accept')
    expect(decide([30], { minMatch: 3 }, 12).outcome).toBe('reject')
    expect(decide([], { minMatch: 3 }, 12).outcome).toBe('reject')
  })
})

describe('distances', () => {
  const claimed = toClaimed([
    { t: 1000, p: '0000000000000000', d: '0000000000000000' },
    { t: 9000, p: 'ffffffffffffffff', d: 'ffffffffffffffff' },
  ])

  it('uses the nearest claimed frame inside +-1 s', () => {
    const out = distances(
      [
        { tMs: 1500, phash: 1n, dhash: 3n },
        { tMs: 5000, phash: 0n, dhash: 0n },
        { tMs: 9000, phash: 0n, dhash: 0n },
      ],
      claimed
    )
    expect(out).toEqual([3, null, 128])
  })
})

describe('pickFrameTimes', () => {
  const frames = [0, 1, 2, 3, 4].map((t) => ({ t: t * 1000 }))

  it('picks k distinct claimed times, sorted', () => {
    const out = pickFrameTimes(frames, 3, seq(0.99, 0, 0.5))
    expect(out).toEqual([0, 2000, 4000])
  })

  it('never picks more than the batch holds', () => {
    expect(pickFrameTimes(frames.slice(0, 2), 5, seq(0.1, 0.9)).length).toBe(2)
  })
})

describe('source mapping', () => {
  it('maps a source id to its provider and the scene_frame source', () => {
    expect(sourceProvider('46.sun.sub')).toBe('sun')
    expect(crowdSource('46.monoschinos.sub')).toBe('crowd:monoschinos')
  })

  it('rejects a malformed source id', () => {
    expect(sourceProvider('nonsense')).toBeNull()
    expect(crowdSource('nonsense')).toBeNull()
  })
})

describe('afterFailure', () => {
  const entry = (attempts: number) => ({ attempts }) as CrowdEntry

  it('retries once, then drops', () => {
    expect(afterFailure(entry(0))).toBe('retry')
    expect(afterFailure(entry(1))).toBe('drop')
  })
})
