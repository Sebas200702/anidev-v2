/**
 * Pure parts of the scene-frame loader (S21): idempotent planning, batching
 * and the index-time filter over a batch plus the stored rows.
 *
 * @module domains/search/__tests__/scripts/scene-load-plan
 */
import { describe, expect, it } from 'vitest'
import type {
  EpisodeRef,
  LoadedFrame,
} from '../../../../../scripts/scene-index/load-episodes'
import {
  batchEpisodes,
  episodeKey,
  filterBatch,
  planEpisodes,
} from '../../../../../scripts/scene-index/load-plan'

const ep = (malId: number, episode: number, rows = 100): EpisodeRef => ({
  malId,
  episode,
  source: 'hop',
  rows,
  binPath: `/x/${malId}/${episode}.bin`,
})

/** Color Layout with real AC energy (not flat). */
const TEXTURED: number[] = Array.from({ length: 33 }, (_, i) =>
  i % 2 ? 30 : 5
)
const FLAT: number[] = Array.from({ length: 33 }, () => 16)

const frame = (
  animeId: number,
  ptsMs: number,
  phash: bigint,
  dhash: bigint,
  cl = TEXTURED
): LoadedFrame => ({
  animeId,
  episode: 1,
  ptsMs,
  phash,
  dhash,
  source: 'hop',
  cl,
  segment: null,
})

const empty = { ids: [], animeIds: [], phash: [], dhash: [] }

describe('planEpisodes', () => {
  it('skips loaded episodes and anime missing from the catalog', () => {
    const plan = planEpisodes(
      [ep(1, 1), ep(1, 2), ep(2, 1), ep(3, 1)],
      new Set([episodeKey(1, 1)]),
      new Set([1, 2])
    )
    expect(plan.pending.map((e) => [e.malId, e.episode])).toEqual([
      [1, 2],
      [2, 1],
    ])
    expect(plan.alreadyLoaded).toBe(1)
    expect(plan.unknownAnime).toEqual([3])
  })

  it('a second run plans nothing once everything is loaded', () => {
    const found = [ep(1, 1), ep(2, 1)]
    const loaded = new Set(found.map((e) => episodeKey(e.malId, e.episode)))
    expect(planEpisodes(found, loaded, new Set([1, 2])).pending).toEqual([])
  })
})

describe('batchEpisodes', () => {
  it('groups episodes by row budget, never splitting one', () => {
    const batches = batchEpisodes(
      [ep(1, 1, 60), ep(1, 2, 60), ep(2, 1, 500), ep(3, 1, 10)],
      100
    )
    expect(batches.map((b) => b.map((e) => e.malId))).toEqual([
      [1],
      [1],
      [2],
      [3],
    ])
    expect(batchEpisodes([ep(1, 1, 40), ep(1, 2, 40)], 100)).toHaveLength(1)
  })
})

describe('filterBatch', () => {
  const P = 0x0123456789abcdefn
  const D = 0xfedcba9876543210n

  it('drops flat frames', () => {
    const { keep, stats } = filterBatch(empty, [
      frame(1, 0, P, D),
      frame(1, 1000, ~P & 0xffffffffffffffffn, D, FLAT),
    ])
    expect(keep.map((f) => f.ptsMs)).toEqual([0])
    expect(stats.flat).toBe(1)
  })

  it('drops frames shared by two anime of the same batch, keeps same-anime repeats', () => {
    const { keep, stats } = filterBatch(empty, [
      frame(1, 0, P, D),
      frame(1, 500, P, D), // same anime: not shared
      frame(2, 0, P ^ 0b11n, D), // near a frame of anime 1: both shared
      frame(3, 0, ~P & 0xffffffffffffffffn, ~D & 0xffffffffffffffffn),
    ])
    expect(keep.map((f) => f.animeId)).toEqual([3])
    expect(stats.shared).toBe(3)
  })

  it('also compares against stored rows and returns stored rows to delete', () => {
    const existing = {
      ids: [10, 11],
      animeIds: [1, 1],
      phash: [P, ~P & 0xffffffffffffffffn],
      dhash: [D, ~D & 0xffffffffffffffffn],
    }
    const { keep, deleteIds } = filterBatch(existing, [
      frame(2, 0, P, D), // identical to stored row 10 of anime 1
      frame(2, 1000, 0x5555555555555555n, 0xaaaaaaaaaaaaaaaan),
    ])
    expect(deleteIds).toEqual([10])
    expect(keep.map((f) => f.ptsMs)).toEqual([1000])
  })

  it('keeps a frame near only its own anime stored rows', () => {
    const existing = { ids: [10], animeIds: [1], phash: [P], dhash: [D] }
    const { keep, deleteIds } = filterBatch(existing, [frame(1, 2000, P, D)])
    expect(keep).toHaveLength(1)
    expect(deleteIds).toEqual([])
  })
})

describe('op/ed tagged frames (S22)', () => {
  const P = 0x0123456789abcdefn
  const D = 0xfedcba9876543210n
  const tagged = (animeId: number, ptsMs: number, p = P, d = D) => ({
    ...frame(animeId, ptsMs, p, d),
    segment: 'op' as const,
  })

  it('keeps tagged frames that two themes of the same anime share', () => {
    const { keep, deleteIds } = filterBatch(empty, [
      tagged(1, 0),
      tagged(1, 30_000, P ^ 0b1n, D), // op2 reuses a shot of op1
    ])
    expect(keep.map((f) => f.segment)).toEqual(['op', 'op'])
    expect(deleteIds).toEqual([])
  })

  it('keeps tagged stored rows that only the same anime matches', () => {
    const existing = { ids: [10], animeIds: [1], phash: [P], dhash: [D] }
    const { keep, deleteIds } = filterBatch(existing, [tagged(1, 5000)])
    expect(keep).toHaveLength(1)
    expect(deleteIds).toEqual([])
  })

  it('still drops a theme shared with another anime (existing rule)', () => {
    const existing = { ids: [10], animeIds: [1], phash: [P], dhash: [D] }
    const { keep, deleteIds } = filterBatch(existing, [tagged(2, 5000)])
    expect(keep).toEqual([])
    expect(deleteIds).toEqual([10])
  })
})
