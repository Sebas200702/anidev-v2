/**
 * Unit tests for the scene layer reduction (S21): hit merging, trace.moe
 * grouping, acceptance threshold and similarity.
 *
 * @module domains/search/__tests__/services/image-search-scene-match
 */

import type { SceneFrameHit } from '@search/repositories/scene-frame'
import { SCENE_MAX_DISTANCE } from '@search/services/image-search/scene-config'
import {
  mergeHitLists,
  pickSceneMatches,
  sceneSimilarity,
} from '@search/services/image-search/scene-match'
import { describe, expect, it } from 'vitest'

const hit = (
  animeId: number,
  episode: number,
  ptsMs: number,
  distance: number
): SceneFrameHit => ({ animeId, episode, ptsMs, distance })

describe('pickSceneMatches', () => {
  it('accepts a frame at the threshold and rejects one above it', () => {
    expect(
      pickSceneMatches([hit(1, 1, 1000, SCENE_MAX_DISTANCE)])
    ).toHaveLength(1)
    expect(pickSceneMatches([hit(1, 1, 1000, SCENE_MAX_DISTANCE + 1)])).toEqual(
      []
    )
  })

  it('merges hits of one episode within 5 s into one match', () => {
    const [match] = pickSceneMatches([
      hit(1, 3, 10_000, 4),
      hit(1, 3, 12_000, 2),
      hit(1, 3, 14_500, 6),
    ])
    expect(match).toEqual({
      animeId: 1,
      episode: 3,
      fromMs: 10_000,
      toMs: 14_500,
      ptsMs: 12_000,
      distance: 2,
    })
  })

  it('keeps hits more than 5 s apart as separate groups of the same anime, reduced to the best', () => {
    const matches = pickSceneMatches([
      hit(1, 3, 10_000, 5),
      hit(1, 3, 40_000, 1),
    ])
    expect(matches).toHaveLength(1)
    expect(matches[0]).toMatchObject({ ptsMs: 40_000, distance: 1 })
  })

  it('orders anime by best distance, one entry each, episode of the best group', () => {
    const matches = pickSceneMatches([
      hit(2, 1, 1000, 8),
      hit(1, 5, 2000, 3),
      hit(1, 6, 9000, 4),
      hit(3, 2, 500, 20),
    ])
    expect(matches.map((m) => [m.animeId, m.episode, m.distance])).toEqual([
      [1, 5, 3],
      [2, 1, 8],
    ])
  })

  it('returns nothing without hits', () => {
    expect(pickSceneMatches([])).toEqual([])
  })
})

describe('mergeHitLists', () => {
  it('keeps the smaller distance of the same frame across variants', () => {
    const merged = mergeHitLists([
      [hit(1, 1, 1000, 9), hit(2, 1, 5, 3)],
      [hit(1, 1, 1000, 4)],
    ])
    expect(merged).toHaveLength(2)
    expect(merged.find((h) => h.animeId === 1)?.distance).toBe(4)
  })
})

describe('sceneSimilarity', () => {
  it('is 1 - distance / 128', () => {
    expect(sceneSimilarity(0)).toBe(1)
    expect(sceneSimilarity(12)).toBe(0.906)
    expect(sceneSimilarity(128)).toBe(0)
  })
})

describe('opening / ending frames (S22)', () => {
  const tagged = (
    animeId: number,
    episode: number,
    ptsMs: number,
    distance: number,
    segment: 'op' | 'ed'
  ): SceneFrameHit => ({ animeId, episode, ptsMs, distance, segment })

  it('marks the match when its best frame is tagged', () => {
    const [match] = pickSceneMatches([
      tagged(1, 1, 30_000, 2, 'op'),
      hit(1, 1, 31_000, 4),
    ])
    expect(match).toMatchObject({ animeId: 1, segment: 'op' })
  })

  it('adds no segment key to an ordinary match', () => {
    const [match] = pickSceneMatches([hit(1, 1, 30_000, 2)])
    expect('segment' in match).toBe(false)
  })

  it('tells an ending from an opening of another anime in the ranking', () => {
    const matches = pickSceneMatches([
      tagged(1, 1, 5000, 3, 'ed'),
      tagged(2, 4, 8000, 1, 'op'),
    ])
    expect(matches.map((m) => [m.animeId, m.segment])).toEqual([
      [2, 'op'],
      [1, 'ed'],
    ])
  })
})
