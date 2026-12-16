/**
 * Manifest of the top-N index run.
 *
 * @module scripts/scene-index/pick-top-types
 */
import type { Manifest } from './types'

export interface DroppedAnime {
  malId: number
  title: string
  episodes: number
}

/** `Manifest` plus what top mode dropped (long series stay allowed negatives). */
export interface TopManifest extends Manifest {
  dropped: DroppedAnime[]
  /** Anime of the top N without any episode to index. */
  empty: DroppedAnime[]
  totalEpisodes: number
  estimatedMinutes: number
}
