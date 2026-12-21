/**
 * Tests for batch validation, range math and the request schemas (S29).
 *
 * @module domains/search/__tests__/services/scene-crowd-validation
 */
import { describe, expect, it } from 'vitest'
import {
  sceneBatchBodySchema,
  sceneSessionBodySchema,
} from '@search/schemas/scene-crowd-schema'
import { batchFramesIssue } from '@search/services/scene-crowd/batch-validation'
import {
  intersectsAny,
  subtractRanges,
} from '@search/services/scene-crowd/ranges'

const H = 'a'.repeat(16)
const frames = (times: number[]) => times.map((t) => ({ t, p: H, d: H }))
const batch = (times: number[], startMs = 0, endMs = 10_000) => ({
  startMs,
  endMs,
  frames: frames(times),
})

describe('batchFramesIssue', () => {
  it('accepts an ascending, in-range, 3 fps batch', () => {
    const times = Array.from({ length: 30 }, (_, i) => Math.round(i * 333))
    expect(batchFramesIssue(batch(times))).toBeNull()
  })
  it('rejects an empty or inverted range', () => {
    expect(batchFramesIssue(batch([5], 10, 10))).toMatch(/greater/)
    expect(batchFramesIssue(batch([5], 10, 5))).toMatch(/greater/)
  })
  it('rejects a span over 300000 ms', () => {
    expect(batchFramesIssue(batch([0], 0, 300_001))).toMatch(/300000/)
    expect(batchFramesIssue(batch([0], 0, 300_000))).toBeNull()
  })
  it('rejects zero frames and more than 1000', () => {
    expect(batchFramesIssue(batch([]))).toMatch(/count/)
    const many = Array.from({ length: 1001 }, (_, i) => i * 300)
    expect(batchFramesIssue(batch(many, 0, 300_000))).toMatch(/count/)
  })
  it('rejects density above 3.2 frames/s', () => {
    const dense = Array.from({ length: 40 }, (_, i) => i * 250)
    expect(batchFramesIssue(batch(dense))).toMatch(/density/)
  })
  it('rejects times outside the range', () => {
    expect(batchFramesIssue(batch([0, 10_001]))).toMatch(/outside/)
    expect(batchFramesIssue(batch([100, 200], 150, 10_000))).toMatch(/outside/)
  })
  it('rejects unordered or duplicate times', () => {
    expect(batchFramesIssue(batch([500, 400]))).toMatch(/ascending/)
    expect(batchFramesIssue(batch([500, 500]))).toMatch(/ascending/)
  })
})

describe('scene crowd schemas', () => {
  const valid = { token: 'x.y', ...batch([0, 400, 800]) }
  it('accepts a valid batch', () => {
    expect(sceneBatchBodySchema.safeParse(valid).success).toBe(true)
  })
  it('rejects non-hex or wrong-length hashes', () => {
    for (const p of ['A'.repeat(16), 'a'.repeat(15), 'g'.repeat(16)]) {
      const body = { ...valid, frames: [{ t: 0, p, d: H }] }
      expect(sceneBatchBodySchema.safeParse(body).success).toBe(false)
    }
  })
  it('rejects a rule broken by the semantic check', () => {
    const body = { ...valid, frames: frames([800, 400]) }
    expect(sceneBatchBodySchema.safeParse(body).success).toBe(false)
  })
  it.each([
    ['animeId over int4', { animeId: 2_147_483_648 }],
    ['episode over 10000', { episode: 10_001 }],
    ['duration over 6 h', { durationMs: 6 * 60 * 60 * 1000 + 1 }],
    ['non-integer episode', { episode: 1.5 }],
    ['free-form sourceId', { sourceId: 'src' }],
    ['path-like sourceId', { sourceId: '../1.sun.sub' }],
    ['uppercase provider', { sourceId: '1.Sun.sub' }],
    ['unknown language', { sourceId: '1.sun.raw' }],
    ['trailing text', { sourceId: '1.sun.sub\n' }],
  ])('rejects a session with %s', (_n, patch) => {
    const ok = {
      animeId: 1,
      episode: 1,
      sourceId: '1.sun.sub',
      durationMs: 1000,
    }
    expect(sceneSessionBodySchema.safeParse({ ...ok, ...patch }).success).toBe(
      false
    )
  })
  it.each(['168760.sun.sub', '46.monoschinos.sub', '46.aniyan.dub'])(
    'accepts the real sourceId %s',
    (sourceId) => {
      const ok = { animeId: 1, episode: 1, durationMs: 1000 }
      expect(
        sceneSessionBodySchema.safeParse({ ...ok, sourceId }).success
      ).toBe(true)
    }
  )
  it('validates the session body and its optional device', () => {
    const ok = {
      animeId: 1,
      episode: 1,
      sourceId: '46.aniyan.sub',
      durationMs: 1_400_000,
    }
    expect(sceneSessionBodySchema.safeParse(ok).success).toBe(true)
    expect(
      sceneSessionBodySchema.safeParse({ ...ok, device: 'coarse' }).success
    ).toBe(true)
    expect(
      sceneSessionBodySchema.safeParse({ ...ok, device: 'tv' }).success
    ).toBe(false)
    expect(
      sceneSessionBodySchema.safeParse({ ...ok, durationMs: 0 }).success
    ).toBe(false)
  })
})

describe('wanted-range math', () => {
  const whole = { startMs: 0, endMs: 1000 }
  it('returns the whole range when nothing is covered', () => {
    expect(subtractRanges(whole, [])).toEqual([whole])
  })
  it('returns nothing when fully covered', () => {
    expect(subtractRanges(whole, [{ startMs: 0, endMs: 1000 }])).toEqual([])
    expect(subtractRanges(whole, [{ startMs: -5, endMs: 2000 }])).toEqual([])
  })
  it('splits around covered pieces, unsorted and overlapping', () => {
    const covered = [
      { startMs: 600, endMs: 700 },
      { startMs: 100, endMs: 300 },
      { startMs: 250, endMs: 400 },
    ]
    expect(subtractRanges(whole, covered)).toEqual([
      { startMs: 0, endMs: 100 },
      { startMs: 400, endMs: 600 },
      { startMs: 700, endMs: 1000 },
    ])
  })
  it('ignores covered ranges outside the whole', () => {
    expect(subtractRanges(whole, [{ startMs: 2000, endMs: 3000 }])).toEqual([
      whole,
    ])
  })
  it('detects intersections of a closed batch range with half-open coverage', () => {
    const covered = [{ startMs: 100, endMs: 200 }]
    expect(intersectsAny(covered, 0, 99)).toBe(false)
    expect(intersectsAny(covered, 0, 100)).toBe(true)
    expect(intersectsAny(covered, 199, 300)).toBe(true)
    expect(intersectsAny(covered, 200, 300)).toBe(false)
  })
})
