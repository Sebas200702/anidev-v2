/**
 * Op/ed probe decision, segment planner and registry (S22).
 *
 * @module domains/search/__tests__/scripts/oped-theme
 */
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  decideTheme,
  type FrameHash,
  type Theme,
} from '../../../../../scripts/scene-index/oped-theme'
import {
  readThemes,
  registerTheme,
} from '../../../../../scripts/scene-index/oped-registry'
import {
  interiorRange,
  planSegments,
  probeIndexes,
  timeline,
  type IntervalDecision,
  type SkipInterval,
} from '../../../../../scripts/scene-index/segment-skip'
import {
  isDropped,
  segmentOf,
  tagsOf,
} from '../../../../../scripts/scene-index/segment-tags'

/** `n` well separated frames: seed picks the theme. */
const frames = (seed: bigint, n = 20): FrameHash[] =>
  Array.from({ length: n }, (_, i) => {
    const x = BigInt(i + 1) * 0x9e3779b97f4a7c15n + seed * 0x632be59bd9b4e019n
    return {
      phash: BigInt.asUintN(64, x * 31n),
      dhash: BigInt.asUintN(64, x * 17n + 5n),
    }
  })
/** Same frames with `bits` pHash bits flipped (a re-encode). */
const noisy = (fs: FrameHash[], bits = 2): FrameHash[] =>
  fs.map((f) => ({ ...f, phash: f.phash ^ ((1n << BigInt(bits)) - 1n) }))
const theme = (id: string, type: 'op' | 'ed', fs: FrameHash[]): Theme => ({
  id,
  type,
  frames: fs,
  firstEpisode: 1,
})

describe('decideTheme', () => {
  const op1 = frames(1n)
  const op2 = frames(2n)

  it('is new when the registry is empty', () => {
    expect(decideTheme(op1, [], 'op')).toEqual({ kind: 'new' })
  })

  it('is known when the probe matches a stored theme', () => {
    const d = decideTheme(
      noisy(op1.slice(5, 9)),
      [theme('op1', 'op', op1)],
      'op'
    )
    expect(d).toMatchObject({ kind: 'known', theme: 'op1' })
  })

  it('tells two themes of one series apart', () => {
    const themes = [theme('op1', 'op', op1), theme('op2', 'op', op2)]
    expect(decideTheme(noisy(op2.slice(3, 8)), themes, 'op')).toMatchObject({
      theme: 'op2',
    })
    expect(decideTheme(frames(3n, 6), themes, 'op')).toEqual({ kind: 'new' })
  })

  it('needs a share of the probe frames to match', () => {
    const mixed = [...op1.slice(0, 1), ...frames(9n, 4)]
    expect(decideTheme(mixed, [theme('op1', 'op', op1)], 'op')).toEqual({
      kind: 'new',
    })
  })

  it('never matches a theme of the other type, nor an empty probe', () => {
    expect(decideTheme(op1, [theme('ed1', 'ed', op1)], 'op')).toEqual({
      kind: 'new',
    })
    expect(decideTheme([], [theme('op1', 'op', op1)], 'op')).toEqual({
      kind: 'new',
    })
  })
})

const segs = timeline(Array(20).fill(6), 0) // 20 segments of 6 s = 120 s
const op: SkipInterval = { type: 'op', startSec: 12, endSec: 72 }

describe('segment planner', () => {
  it('finds the segments inside the interval shrunk by 1 s', () => {
    // [12,72] shrunk to [13,71]: segments 3..10 (18..66); 2 starts at 12 < 13
    expect(interiorRange(segs, op)).toEqual({ from: 3, to: 10 })
  })

  it('has no interior in an interval shorter than a segment', () => {
    expect(interiorRange(segs, { ...op, startSec: 12, endSec: 17 })).toBeNull()
  })

  it('probes the middle segments', () => {
    expect(probeIndexes({ from: 3, to: 10 })).toEqual([6, 7])
    expect(probeIndexes({ from: 4, to: 4 })).toEqual([4])
  })

  it('skips a known theme, keeps the edges and drops their frames', () => {
    const range = interiorRange(segs, op)
    const d: IntervalDecision = {
      interval: op,
      range,
      action: 'skip',
      theme: 'op1',
    }
    const plan = planSegments(segs, [d])
    expect(plan.chunks).toEqual([
      { from: 0, to: 2 },
      { from: 11, to: 19 },
    ])
    expect(plan.skippedSegments).toBe(8)
    expect(plan.skippedSec).toBe(48)
    expect(isDropped(plan.drop, 13_000)).toBe(true)
    expect(isDropped(plan.drop, 11_000)).toBe(false)
  })

  it('indexes and tags a new theme without skipping anything', () => {
    const d: IntervalDecision = {
      interval: op,
      range: interiorRange(segs, op),
      action: 'index',
      theme: 'op2',
    }
    const plan = planSegments(segs, [d])
    expect(plan.chunks).toEqual([{ from: 0, to: 19 }])
    expect(plan.drop).toEqual([])
    const tags = tagsOf([d])
    expect(tags).toEqual([{ ...op, theme: 'op2' }])
    expect(segmentOf(tags, 30_000)).toBe('op')
    expect(segmentOf(tags, 80_000)).toBeNull()
  })

  it('plans a whole-episode pass without AniSkip data', () => {
    const plan = planSegments(segs, [])
    expect(plan.chunks).toEqual([{ from: 0, to: 19 }])
    expect(plan.skippedSegments).toBe(0)
    expect(tagsOf([])).toEqual([])
    expect(segmentOf(undefined, 5000)).toBeNull()
  })

  it('handles an opening and an ending in one episode', () => {
    const ed: SkipInterval = { type: 'ed', startSec: 90, endSec: 120 }
    const plan = planSegments(segs, [
      {
        interval: op,
        range: interiorRange(segs, op),
        action: 'skip',
        theme: 'op1',
      },
      {
        interval: ed,
        range: interiorRange(segs, ed),
        action: 'skip',
        theme: 'ed1',
      },
    ])
    expect(plan.chunks).toEqual([
      { from: 0, to: 2 },
      { from: 11, to: 15 },
      { from: 19, to: 19 },
    ])
  })
})

describe('theme registry', () => {
  const dirs: string[] = []
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
  })
  const tmp = () => {
    const d = mkdtempSync(join(tmpdir(), 'oped-'))
    dirs.push(d)
    return d
  }

  it('numbers themes in order of discovery and persists the frames', async () => {
    const dir = tmp()
    expect(await registerTheme(7, 'op', frames(1n), 1, dir)).toBe('op1')
    expect(await registerTheme(7, 'op', frames(2n), 14, dir)).toBe('op2')
    expect(await registerTheme(7, 'ed', frames(3n), 1, dir)).toBe('ed1')
    const themes = readThemes(7, dir)
    expect(themes.map((t) => t.id)).toEqual(['op1', 'op2', 'ed1'])
    expect(themes[0].frames[0]).toEqual(frames(1n)[0])
    expect(readdirSync(join(dir, 'oped'))).toEqual(['7.json'])
  })

  it('reuses the id when another shard registered the same theme', async () => {
    const dir = tmp()
    await registerTheme(7, 'op', frames(1n), 1, dir)
    expect(await registerTheme(7, 'op', noisy(frames(1n)), 2, dir)).toBe('op1')
    expect(readThemes(7, dir)).toHaveLength(1)
  })

  it('loses no theme under concurrent writers', async () => {
    const dir = tmp()
    const ids = await Promise.all(
      [1n, 2n, 3n, 4n, 5n].map((s) => registerTheme(7, 'op', frames(s), 1, dir))
    )
    expect(new Set(ids).size).toBe(5)
    expect(readThemes(7, dir)).toHaveLength(5)
  })
})
