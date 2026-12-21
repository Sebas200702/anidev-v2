/**
 * Shared types of the dev-only scene-hash lab (S28 phase 1).
 *
 * @module domains/search/components/scene-hash-lab/types
 */
import type { IndexedAnimeEntry } from '@search/repositories/scene-frame'

/** One indexed frame with parsed hashes. */
export interface IndexedFrame {
  ptsMs: number
  phash: bigint
  dhash: bigint
}

/** Best distances of one sampled frame within the time window. */
export interface SampleMatch {
  ptsMs: number
  /** `null` when no indexed frame lies within the window. */
  minP: number | null
  minD: number | null
  minCombined: number | null
}

/** Props of the lab component. */
export interface SceneHashLabProps {
  entries: IndexedAnimeEntry[]
  malId: number
  episode: number
  maxDistance: number
}
