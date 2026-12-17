/**
 * Reduces the banded candidate rows to answers (S21): trace.moe grouping
 * (hits of one episode within 5 s become one match), the acceptance
 * threshold, and one match per anime.
 *
 * @module domains/search/services/image-search/scene-match
 */

import { groupMatches } from '@lib/scene-fingerprint'
import type {
  SceneFrameHit,
  SceneSegment,
} from '@search/repositories/scene-frame'
import {
  SCENE_GROUP_WINDOW_MS,
  SCENE_HASH_BITS,
  SCENE_MATCH_LIMIT,
  SCENE_MAX_DISTANCE,
} from './scene-config'

/** The best matching moment of one anime. */
export interface SceneMatch {
  animeId: number
  episode: number
  /** Time span merged into this match, ms. */
  fromMs: number
  toMs: number
  /** Time of the closest frame, ms. */
  ptsMs: number
  distance: number
  /** The best frame is an opening / ending frame (S22): the answer carries no episode or time. */
  segment?: SceneSegment
}

/** Keeps the smaller distance of rows that are the same indexed frame. */
export const mergeHitLists = (
  lists: readonly (readonly SceneFrameHit[])[]
): SceneFrameHit[] => {
  const best = new Map<string, SceneFrameHit>()
  for (const hit of lists.flat()) {
    const key = `${hit.animeId}:${hit.episode}:${hit.ptsMs}`
    const known = best.get(key)
    if (!known || hit.distance < known.distance) best.set(key, hit)
  }
  return [...best.values()]
}

/**
 * Accepted matches, best first: grouped per anime + episode within 5 s,
 * limited to the top groups, cut at `maxDistance` and reduced to the best
 * group of each anime. Empty when even the best frame is too far.
 */
export const pickSceneMatches = (
  hits: readonly SceneFrameHit[],
  maxDistance = SCENE_MAX_DISTANCE
): SceneMatch[] => {
  const files = new Map<string, number>()
  const segments = new Map<string, SceneSegment>()
  const owners: { animeId: number; episode: number }[] = []
  const grouped = groupMatches(
    hits.map((h) => {
      const key = `${h.animeId}:${h.episode}`
      if (!files.has(key)) {
        files.set(key, owners.length)
        owners.push({ animeId: h.animeId, episode: h.episode })
      }
      if (h.segment) segments.set(`${files.get(key)}:${h.ptsMs}`, h.segment)
      return {
        file: files.get(key) as number,
        ptsMs: h.ptsMs,
        distance: h.distance,
      }
    }),
    SCENE_GROUP_WINDOW_MS,
    SCENE_MATCH_LIMIT
  )
  const seen = new Set<number>()
  const out: SceneMatch[] = []
  for (const m of grouped) {
    if (m.distance > maxDistance) break
    const { animeId, episode } = owners[m.file]
    if (seen.has(animeId)) continue
    seen.add(animeId)
    out.push({
      animeId,
      episode,
      fromMs: m.fromMs,
      toMs: m.toMs,
      ptsMs: m.ptsMs,
      distance: m.distance,
      ...(segments.has(`${m.file}:${m.ptsMs}`) && {
        segment: segments.get(`${m.file}:${m.ptsMs}`),
      }),
    })
  }
  return out
}

/** `1 - distance / 128`, rounded to 3 decimals. */
export const sceneSimilarity = (distance: number): number =>
  Math.round((1 - distance / SCENE_HASH_BITS) * 1000) / 1000
